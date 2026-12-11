"""FastAPI routes for DepthForge AI Image-to-3D reconstruction and hardened workspace API."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
import logging
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional, Tuple

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse

from app.ai.model_adapter import get_model_adapter, list_model_adapters
from app.config import settings
from app.schemas import (
    ApiResponse,
    EngineInfo,
    FeedbackRequest,
    FeedbackResponse,
    GenerationResponse,
    HealthResponse,
    HistoryEntry,
    LoginRateLimitRequest,
    MeshDimensions,
    MeshStats,
    PreprocessResponse,
    ProjectCreateRequest,
    ProjectRecord,
    ProjectUpdateRequest,
    RegisterRequest,
    UploadResponse,
    WorkspaceStats,
)
from app.services.backup_service import create_daily_workspace_backup
from app.services.image_processor import MAX_IMAGE_DIM, MIN_IMAGE_DIM, preprocess_image
from app.services.storage_service import workspace_store
from app.utils.auth import (
    require_admin_access,
    require_user_id,
    resolve_authenticated_user_id,
)
from app.utils.rate_limit import (
    check_rate_limit,
    enforce_rate_limit,
    get_client_ip,
    reset_rate_limit_bucket,
)
from app.utils.signing import create_signed_download_params, verify_signed_download_params

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["DepthForge API"])

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
_WORKER_POOL = ThreadPoolExecutor(max_workers=2, thread_name_prefix="depthforge-ai")


def _validate_upload(file: UploadFile, contents: bytes) -> None:
    if file.content_type and file.content_type.lower() not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format. Please upload a valid JPG, PNG, or WEBP image.",
        )
    max_bytes = settings.max_upload_mb * 1024 * 1024
    if len(contents) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(contents) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Image exceeds {settings.max_upload_mb} MB upload limit.",
        )


def _load_image_bytes_from_file_or_id(
    file: Optional[UploadFile],
    contents: Optional[bytes],
    image_id: Optional[str],
) -> Tuple[bytes, str]:
    """Accept either an uploaded file or a previously uploaded image_id from /api/upload."""
    if file is not None and contents is not None and len(contents) > 0:
        _validate_upload(file, contents)
        return contents, file.filename or "upload.png"

    if image_id:
        clean_id = "".join(c for c in image_id.strip() if c.isalnum() or c in "-_")
        if not clean_id:
            raise HTTPException(status_code=400, detail="Invalid image identifier.")
        upload_dir = settings.storage_path / "uploads" / clean_id
        if upload_dir.is_dir():
            for candidate in upload_dir.iterdir():
                if candidate.is_file() and candidate.name.startswith("original"):
                    return candidate.read_bytes(), candidate.name
        raise HTTPException(status_code=404, detail="Uploaded image not found.")

    raise HTTPException(status_code=400, detail="Provide either an image file or a valid image_id.")


def _assert_job_access(job: dict, requester_id: Optional[str]) -> None:
    owner_id = job.get("user_id")
    if owner_id and owner_id != requester_id:
        raise HTTPException(status_code=403, detail="Access denied to another user's generated job.")


def _get_engines_list() -> List[EngineInfo]:
    return [
        EngineInfo(
            id=item["id"],
            name=item["name"],
            available=bool(item["available"]),
            device=str(item["device"]),
            notes=str(item["notes"]),
            metrics=item.get("metrics"),
        )
        for item in list_model_adapters()
    ]


@router.get("/health", response_model=ApiResponse[HealthResponse])
def health_check() -> ApiResponse[HealthResponse]:
    engines = _get_engines_list()
    preferred = next(
        (
            e
            for e in engines
            if e.id in {"triposr", "neural_gpu", "cloud_api", "depthforge_net"} and e.available
        ),
        None,
    )
    gpu_available = any("cuda" in e.device.lower() or "gpu" in e.device.lower() for e in engines if e.available)
    default_engine = preferred.id if preferred else "depth_mesh"
    payload = HealthResponse(
        status="ok",
        service="DepthForge AI Backend",
        version="1.0.0",
        gpu_available=gpu_available,
        active_default_engine=default_engine,
        engines=engines,
    )
    return ApiResponse(success=True, message="DepthForge backend healthy", data=payload)


@router.get("/engines", response_model=ApiResponse[List[EngineInfo]])
def list_engines() -> ApiResponse[List[EngineInfo]]:
    return ApiResponse(
        success=True,
        message="Available reconstruction engines retrieved",
        data=_get_engines_list(),
    )


@router.post("/auth/login-rate-limit", response_model=ApiResponse[dict])
def login_rate_limit_gate(
    request: Request,
    payload: LoginRateLimitRequest,
) -> ApiResponse[dict]:
    """Server-side login brute-force protection keyed by IP + normalized email."""
    ip = get_client_ip(request)
    bucket = f"login:{ip}:{payload.email}"
    max_attempts = settings.depthforge_login_rate_limit
    window = settings.depthforge_login_window_seconds

    if payload.action == "reset":
        reset_rate_limit_bucket(bucket)
        return ApiResponse(success=True, message="Login rate limit reset", data={"allowed": True})

    if payload.action == "failure":
        allowed, retry_after = check_rate_limit(bucket, max_attempts, window)
        if not allowed:
            raise HTTPException(
                status_code=429,
                detail=f"Too many failed login attempts. Please wait {retry_after} seconds before retrying.",
                headers={"Retry-After": str(retry_after)},
            )
        return ApiResponse(success=True, message="Failure recorded", data={"allowed": True})

    # action == "check": enforce global IP ceiling without consuming a failure strike
    enforce_rate_limit(request, "login-ip-check", max_attempts * 4, window)
    return ApiResponse(success=True, message="Login attempt allowed", data={"allowed": True})


@router.post("/auth/register", response_model=ApiResponse[dict], status_code=201)
async def register_without_email_verification(
    request: Request,
    payload: RegisterRequest,
) -> ApiResponse[dict]:
    """Create a confirmed Supabase account server-side so sign-up needs no email verification link."""
    import httpx

    enforce_rate_limit(request, "register", 10, 300)
    supabase_url = settings.supabase_url.strip().rstrip("/")
    service_role = settings.supabase_service_role_key.strip()
    if not supabase_url or not service_role:
        raise HTTPException(
            status_code=501,
            detail="Direct account provisioning is not configured on this server.",
        )

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            res = await client.post(
                f"{supabase_url}/auth/v1/admin/users",
                headers={
                    "apikey": service_role,
                    "Authorization": f"Bearer {service_role}",
                    "Content-Type": "application/json",
                },
                json={
                    "email": payload.email,
                    "password": payload.password,
                    "email_confirm": True,
                    "user_metadata": {"full_name": payload.full_name},
                },
            )
    except Exception as exc:
        logger.warning("Supabase admin registration request failed: %s", exc)
        raise HTTPException(status_code=503, detail="Authentication service temporarily unavailable.") from None

    if res.status_code in (200, 201):
        return ApiResponse(
            success=True,
            message="Account created",
            data={"created": True, "auto_confirmed": True},
        )

    body_text = ""
    try:
        body_json = res.json()
        body_text = str(body_json.get("msg") or body_json.get("message") or body_json.get("error_description") or "")
    except Exception:
        body_text = res.text or ""

    lowered = body_text.lower()
    if res.status_code == 422 or "already" in lowered or "exists" in lowered or "registered" in lowered:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    if res.status_code in (401, 403) or "invalid api key" in lowered or "not allowed" in lowered:
        logger.warning("Supabase admin key rejected (%s); falling back to client signup.", res.status_code)
        raise HTTPException(status_code=501, detail="Direct admin provisioning key unavailable.")

    logger.warning("Supabase admin registration rejected (%s): %s", res.status_code, body_text[:200])
    raise HTTPException(status_code=400, detail="Unable to create account. Please verify your details.")


@router.post("/upload", response_model=ApiResponse[UploadResponse])
async def upload_image(
    request: Request,
    file: UploadFile = File(...),
) -> ApiResponse[UploadResponse]:
    """Validate and preserve an uploaded image without modifying the original file."""
    import io
    from PIL import Image

    enforce_rate_limit(request, "upload", 40, 60)
    contents = await file.read()
    _validate_upload(file, contents)
    try:
        img = Image.open(io.BytesIO(contents))
        img.load()
        width, height = img.size
    except Exception as exc:
        logger.warning("Invalid image upload rejected: %s", exc)
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid image.") from None

    if width < MIN_IMAGE_DIM or height < MIN_IMAGE_DIM:
        raise HTTPException(
            status_code=400,
            detail=f"Image dimensions ({width}×{height}) below minimum {MIN_IMAGE_DIM}×{MIN_IMAGE_DIM}px.",
        )
    if width > MAX_IMAGE_DIM or height > MAX_IMAGE_DIM:
        raise HTTPException(
            status_code=400,
            detail=f"Image dimensions ({width}×{height}) exceed maximum {MAX_IMAGE_DIM}×{MAX_IMAGE_DIM}px.",
        )

    image_id = str(uuid.uuid4())[:12]
    ext = Path(file.filename or "upload.png").suffix.lower()
    if ext not in {".png", ".jpg", ".jpeg", ".webp"}:
        ext = ".png"
    upload_dir = settings.storage_path / "uploads" / image_id
    upload_dir.mkdir(parents=True, exist_ok=True)
    target = upload_dir / f"original{ext}"
    target.write_bytes(contents)

    payload = UploadResponse(
        image_id=image_id,
        upload_id=image_id,
        filename=Path(file.filename or f"original{ext}").name,
        content_type=file.content_type or "image/png",
        size_bytes=len(contents),
        width=width,
        height=height,
        original_url=f"/storage/uploads/{image_id}/original{ext}",
    )
    return ApiResponse(success=True, message="Image uploaded and validated", data=payload)


def _parse_crop_box(
    crop_x: Optional[float],
    crop_y: Optional[float],
    crop_w: Optional[float],
    crop_h: Optional[float],
) -> Optional[tuple[float, float, float, float]]:
    if None in (crop_x, crop_y, crop_w, crop_h):
        return None
    cx = max(0.0, min(0.95, float(crop_x)))
    cy = max(0.0, min(0.95, float(crop_y)))
    cw = max(0.05, min(1.0 - cx, float(crop_w)))
    ch = max(0.05, min(1.0 - cy, float(crop_h)))
    if cx <= 0.001 and cy <= 0.001 and cw >= 0.999 and ch >= 0.999:
        return None
    return (cx, cy, cw, ch)


@router.post("/preprocess", response_model=ApiResponse[PreprocessResponse])
async def preprocess_endpoint(
    request: Request,
    file: Optional[UploadFile] = File(default=None),
    image_id: Optional[str] = Form(default=None),
    remove_background: bool = Form(True),
    crop_x: Optional[float] = Form(None),
    crop_y: Optional[float] = Form(None),
    crop_w: Optional[float] = Form(None),
    crop_h: Optional[float] = Form(None),
) -> ApiResponse[PreprocessResponse]:
    enforce_rate_limit(request, "preprocess", 40, 60)
    raw_bytes = await file.read() if file is not None else None
    contents, _ = _load_image_bytes_from_file_or_id(file, raw_bytes, image_id)

    job_id = str(uuid.uuid4())[:12]
    job_dir = settings.storage_path / "models" / job_id
    crop_box = _parse_crop_box(crop_x, crop_y, crop_w, crop_h)
    try:
        prep = await run_in_threadpool(
            preprocess_image, contents, job_dir, 512, remove_background, crop_box
        )
    except ValueError as val_exc:
        raise HTTPException(status_code=400, detail=str(val_exc)) from None
    except Exception as exc:
        logger.exception("Image preprocessing error for job %s: %s", job_id, exc)
        raise HTTPException(
            status_code=400,
            detail="Image preprocessing failed. Please ensure the file is a valid JPG or PNG.",
        ) from None

    payload = PreprocessResponse(
        job_id=job_id,
        segmentation_method=prep["segmentation_method"],
        original_url=f"/storage/models/{job_id}/original.png",
        preprocessed_url=f"/storage/models/{job_id}/preprocessed.png",
        mask_url=f"/storage/models/{job_id}/mask.png",
        original_width=prep["original_width"],
        original_height=prep["original_height"],
        width=prep["width"],
        height=prep["height"],
        foreground_ratio=prep["foreground_ratio"],
        dominant_colors=prep["dominant_colors"],
        color_distribution=prep["color_distribution"],
        material_estimate=prep["material_estimate"],
    )
    return ApiResponse(success=True, message="Image preprocessed successfully", data=payload)


def _execute_reconstruction_job(
    *,
    job_id: str,
    history_id: str,
    effective_user: Optional[str],
    contents: bytes,
    clean_title: str,
    requested_engine: str,
    remove_background: bool,
    grid_resolution: int,
    depth_scale: float,
    smooth_iterations: int,
    preserve_colors: bool,
    output_format: str,
    crop_box: Optional[tuple[float, float, float, float]],
    start_ms: float,
    created_at: str,
) -> GenerationResponse:
    """CPU/GPU worker task executed in a thread pool so FastAPI never blocks normal requests."""
    job_dir = settings.storage_path / "models" / job_id
    try:
        workspace_store.update_job(job_id, status="processing", progress_stage="preprocessing")
        prep = preprocess_image(contents, job_dir, remove_bg=remove_background, crop_box=crop_box)
        workspace_store.update_history(
            history_id,
            title=clean_title,
            input_image_url=f"/storage/models/{job_id}/original.png",
        )

        requested_adapter = get_model_adapter(requested_engine)
        note: Optional[str] = None

        if requested_engine in {"triposr", "neural_gpu", "cloud_api", "depthforge_net"}:
            eng_status = requested_adapter.status()
            if not eng_status["available"]:
                raise HTTPException(status_code=422, detail=eng_status["notes"])

        # Select highest-fidelity available engine when engine=auto
        chosen_adapter = None
        if requested_engine == "auto":
            for candidate_id in ("triposr", "neural_gpu", "cloud_api", "depthforge_net"):
                cand = get_model_adapter(candidate_id)
                if cand.status()["available"]:
                    chosen_adapter = cand
                    break
        elif requested_engine in {"triposr", "neural_gpu", "cloud_api", "depthforge_net"}:
            chosen_adapter = requested_adapter

        workspace_store.update_job(job_id, status="processing", progress_stage="reconstructing_3d")
        recon_options = {
            "model_id": settings.triposr_model_id,
            "grid_resolution": grid_resolution,
            "depth_scale": max(0.15, min(0.85, float(depth_scale))),
            "smooth_iterations": max(0, min(10, int(smooth_iterations))),
            "preserve_colors": preserve_colors,
        }
        if chosen_adapter is not None:
            mesh_res = chosen_adapter.reconstruct(
                prep,
                job_dir,
                recon_options,
            )
        else:
            depth_adapter = get_model_adapter("depth_mesh")
            mesh_res = depth_adapter.reconstruct(
                prep,
                job_dir,
                recon_options,
            )
    except HTTPException as http_exc:
        duration_ms = int((time.perf_counter() - start_ms) * 1000)
        workspace_store.update_history(
            history_id,
            status="failed",
            duration_ms=duration_ms,
            error_message=str(http_exc.detail),
        )
        workspace_store.update_job(
            job_id,
            status="failed",
            progress_stage="failed",
            duration_ms=duration_ms,
            error_message=str(http_exc.detail),
        )
        raise
    except ValueError as val_exc:
        duration_ms = int((time.perf_counter() - start_ms) * 1000)
        safe_msg = str(val_exc)
        workspace_store.update_history(
            history_id,
            status="failed",
            duration_ms=duration_ms,
            error_message=safe_msg,
        )
        workspace_store.update_job(
            job_id,
            status="failed",
            progress_stage="failed",
            duration_ms=duration_ms,
            error_message=safe_msg,
        )
        raise HTTPException(status_code=400, detail=safe_msg) from None
    except Exception as exc:
        logger.exception("3D reconstruction error for job %s: %s", job_id, exc)
        duration_ms = int((time.perf_counter() - start_ms) * 1000)
        safe_msg = "3D reconstruction could not complete. Please verify your image and retry."
        workspace_store.update_history(
            history_id,
            status="failed",
            duration_ms=duration_ms,
            error_message=safe_msg,
        )
        workspace_store.update_job(
            job_id,
            status="failed",
            progress_stage="failed",
            duration_ms=duration_ms,
            error_message=safe_msg,
        )
        raise HTTPException(status_code=500, detail=safe_msg) from None

    engine_executed = mesh_res["engine_executed"]
    depth_method = mesh_res["depth_method"]
    texture_info = mesh_res["texture_info"]

    duration_ms = int((time.perf_counter() - start_ms) * 1000)
    completed_at = datetime.now(timezone.utc).isoformat()
    primary_fmt = output_format.lower().strip()
    if primary_fmt not in {"glb", "obj", "stl"}:
        primary_fmt = "glb"

    stats = MeshStats(
        vertex_count=mesh_res["vertex_count"],
        face_count=mesh_res["face_count"],
        is_watertight=mesh_res["is_watertight"],
        is_volume=mesh_res.get("is_volume", False),
        normals_valid=mesh_res.get("normals_valid", True),
        manufacturing_ready=mesh_res.get("manufacturing_ready", False),
        dimensions=MeshDimensions(**mesh_res["dimensions"]),
        file_sizes_bytes=mesh_res["file_sizes_bytes"],
    )

    response = GenerationResponse(
        job_id=job_id,
        user_id=effective_user,
        title=clean_title,
        status="completed",
        progress_stage="completed",
        engine_requested=requested_engine,
        engine_executed=engine_executed,
        segmentation_method=prep["segmentation_method"],
        depth_method=depth_method,
        duration_ms=duration_ms,
        original_url=f"/storage/models/{job_id}/original.png",
        preprocessed_url=f"/storage/models/{job_id}/preprocessed.png",
        depth_map_url=f"/storage/models/{job_id}/depth_map.png",
        glb_url=f"/storage/models/{job_id}/model.glb",
        obj_url=f"/storage/models/{job_id}/model.obj",
        stl_url=f"/storage/models/{job_id}/model.stl",
        dominant_colors=prep["dominant_colors"],
        color_distribution=prep["color_distribution"],
        material_estimate=prep["material_estimate"],
        texture_info=texture_info,
        primary_format=primary_fmt,
        stats=stats,
        created_at=created_at,
        completed_at=completed_at,
        note=note,
    )

    workspace_store.save_job(response.model_dump())
    workspace_store.update_history(
        history_id,
        engine_executed=engine_executed,
        status="completed",
        duration_ms=duration_ms,
        vertex_count=stats.vertex_count,
        face_count=stats.face_count,
        input_image_url=response.original_url,
        glb_url=response.glb_url,
        extra={
            "segmentation_method": prep["segmentation_method"],
            "depth_method": depth_method,
        },
    )
    return response


@router.post("/generate", response_model=ApiResponse[GenerationResponse])
async def generate_3d_model(
    request: Request,
    file: Optional[UploadFile] = File(default=None),
    image_id: Optional[str] = Form(default=None),
    title: str = Form("Untitled Model"),
    engine: str = Form("auto"),
    remove_background: bool = Form(True),
    grid_resolution: int = Form(160),
    depth_scale: float = Form(0.42),
    smooth_iterations: int = Form(4),
    preserve_colors: bool = Form(True),
    output_format: str = Form("glb"),
    async_mode: bool = Form(False),
    crop_x: Optional[float] = Form(None),
    crop_y: Optional[float] = Form(None),
    crop_w: Optional[float] = Form(None),
    crop_h: Optional[float] = Form(None),
    user_id: Optional[str] = Form(None),
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> ApiResponse[GenerationResponse]:
    enforce_rate_limit(request, "generate", 20, 60)
    start_ms = time.perf_counter()
    raw_bytes = await file.read() if file is not None else None
    effective_user = auth_user_id or (None if settings.is_production else user_id)
    requested_engine = engine.lower().strip()
    job_id = str(uuid.uuid4())[:12]
    history_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()

    initial_title = title.strip()[:120] or (
        Path(file.filename).stem[:120] if file and file.filename else "Generated Model"
    )
    workspace_store.append_history(
        HistoryEntry(
            id=history_id,
            job_id=job_id,
            title=initial_title,
            engine_requested=requested_engine,
            engine_executed=requested_engine,
            status="processing",
            duration_ms=0,
            vertex_count=0,
            face_count=0,
            created_at=created_at,
            user_id=effective_user,
        )
    )

    try:
        contents, resolved_name = _load_image_bytes_from_file_or_id(file, raw_bytes, image_id)
    except HTTPException as exc:
        duration_ms = int((time.perf_counter() - start_ms) * 1000)
        workspace_store.update_history(
            history_id,
            status="failed",
            duration_ms=duration_ms,
            error_message=str(exc.detail),
        )
        raise

    clean_title = title.strip()[:120] or (Path(resolved_name).stem[:120] or "Generated Model")
    crop_box = _parse_crop_box(crop_x, crop_y, crop_w, crop_h)

    queued_record = GenerationResponse(
        job_id=job_id,
        user_id=effective_user,
        title=clean_title,
        status="queued",
        progress_stage="queued",
        engine_requested=requested_engine,
        engine_executed=requested_engine,
        segmentation_method="pending",
        depth_method="pending",
        duration_ms=0,
        original_url=f"/storage/models/{job_id}/original.png",
        preprocessed_url=f"/storage/models/{job_id}/preprocessed.png",
        depth_map_url=f"/storage/models/{job_id}/depth_map.png",
        glb_url=f"/storage/models/{job_id}/model.glb",
        created_at=created_at,
    )
    workspace_store.save_job(queued_record.model_dump())

    job_kwargs = dict(
        job_id=job_id,
        history_id=history_id,
        effective_user=effective_user,
        contents=contents,
        clean_title=clean_title,
        requested_engine=requested_engine,
        remove_background=remove_background,
        grid_resolution=grid_resolution,
        depth_scale=depth_scale,
        smooth_iterations=smooth_iterations,
        preserve_colors=preserve_colors,
        output_format=output_format,
        crop_box=crop_box,
        start_ms=start_ms,
        created_at=created_at,
    )

    if async_mode:
        def _bg_runner() -> None:
            try:
                _execute_reconstruction_job(**job_kwargs)
            except Exception:
                pass

        _WORKER_POOL.submit(_bg_runner)
        return ApiResponse(success=True, message="Generation queued", data=queued_record)

    response = await run_in_threadpool(_execute_reconstruction_job, **job_kwargs)
    return ApiResponse(success=True, message="3D model generated successfully", data=response)


@router.get("/generate/{job_id}", response_model=ApiResponse[GenerationResponse])
def get_generation_job(
    job_id: str,
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> ApiResponse[GenerationResponse]:
    job = workspace_store.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Generation job not found.")
    _assert_job_access(job, auth_user_id)
    return ApiResponse(
        success=True,
        message="Generation job retrieved",
        data=GenerationResponse(**job),
    )


@router.get("/models/{job_id}", response_model=ApiResponse[GenerationResponse])
def get_generated_model(
    job_id: str,
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> ApiResponse[GenerationResponse]:
    job = workspace_store.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Generated model job not found.")
    _assert_job_access(job, auth_user_id)
    return ApiResponse(
        success=True,
        message="Generated model retrieved",
        data=GenerationResponse(**job),
    )


@router.get("/models/{job_id}/export/{fmt}")
def export_generated_model(
    job_id: str,
    fmt: str,
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> FileResponse:
    fmt_clean = fmt.lower().strip()
    if fmt_clean not in {"glb", "obj", "stl"}:
        raise HTTPException(status_code=400, detail="Format must be glb, obj, or stl.")
    job = workspace_store.get_job(job_id)
    if job:
        _assert_job_access(job, auth_user_id)
    clean_job_id = "".join(c for c in job_id if c.isalnum() or c in "-_")
    model_file = settings.storage_path / "models" / clean_job_id / f"model.{fmt_clean}"
    if not model_file.exists():
        raise HTTPException(status_code=404, detail="Requested 3D file not found.")
    media_types = {
        "glb": "model/gltf-binary",
        "obj": "text/plain; charset=utf-8",
        "stl": "application/sla",
    }
    return FileResponse(
        path=model_file,
        media_type=media_types[fmt_clean],
        filename=f"depthforge-{clean_job_id}.{fmt_clean}",
    )


@router.get("/download/{project_id}/signed-url", response_model=ApiResponse[dict])
def get_signed_project_download_url(
    project_id: str,
    fmt: str = Query("glb"),
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> ApiResponse[dict]:
    fmt_clean = fmt.lower().strip()
    if fmt_clean not in {"glb", "obj", "stl"}:
        raise HTTPException(status_code=400, detail="Format must be glb, obj, or stl.")
    record = workspace_store.get_project(project_id)
    if not record:
        raise HTTPException(status_code=404, detail="Project not found.")
    if not record.is_public and record.user_id and auth_user_id != record.user_id:
        raise HTTPException(status_code=403, detail="Access denied to another user's project.")
    signed = create_signed_download_params(project_id, fmt_clean)
    return ApiResponse(
        success=True,
        message="Signed download URL created",
        data={
            "url": f"/api/download/{project_id}?fmt={fmt_clean}&expires={signed['expires']}&sig={signed['sig']}",
            "expires": signed["expires"],
        },
    )


@router.get("/download/{project_id}")
def download_project_model(
    project_id: str,
    fmt: str = Query("glb"),
    expires: Optional[int] = Query(None),
    sig: Optional[str] = Query(None),
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> FileResponse:
    fmt_clean = fmt.lower().strip()
    if fmt_clean not in {"glb", "obj", "stl"}:
        raise HTTPException(status_code=400, detail="Format must be glb, obj, or stl.")

    record = workspace_store.get_project(project_id)
    if not record:
        raise HTTPException(status_code=404, detail="Project not found.")

    signed_valid = (
        expires is not None
        and sig is not None
        and verify_signed_download_params(project_id, fmt_clean, expires, sig)
    )
    if not signed_valid and not record.is_public and record.user_id and auth_user_id != record.user_id:
        raise HTTPException(status_code=403, detail="Access denied to another user's generated model.")

    parts = Path(record.glb_url).parts
    job_id = parts[-2] if len(parts) >= 2 else ""
    model_file = settings.storage_path / "models" / job_id / f"model.{fmt_clean}"
    if not model_file.exists():
        raise HTTPException(status_code=404, detail="Generated model file not found on storage.")

    media_types = {
        "glb": "model/gltf-binary",
        "obj": "text/plain; charset=utf-8",
        "stl": "application/sla",
    }
    safe_name = "".join(c if c.isalnum() or c in "-_" else "-" for c in record.title).strip("-") or project_id
    return FileResponse(
        path=model_file,
        media_type=media_types[fmt_clean],
        filename=f"{safe_name}.{fmt_clean}",
    )


@router.get("/projects", response_model=ApiResponse[List[ProjectRecord]])
def list_projects(
    public_only: bool = Query(False),
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> ApiResponse[List[ProjectRecord]]:
    if public_only:
        return ApiResponse(
            success=True,
            message="Public showcase projects retrieved",
            data=workspace_store.list_projects(public_only=True),
        )
    owner = require_user_id(auth_user_id)
    return ApiResponse(
        success=True,
        message="Projects retrieved",
        data=workspace_store.list_projects(user_id=owner, public_only=False),
    )


@router.post("/projects", response_model=ApiResponse[ProjectRecord], status_code=201)
def create_project(
    req: ProjectCreateRequest,
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> ApiResponse[ProjectRecord]:
    effective_user = auth_user_id or (None if settings.is_production else req.user_id)
    owner = require_user_id(effective_user)
    req.user_id = owner

    job = workspace_store.get_job(req.job_id)
    if job:
        _assert_job_access(job, owner)

    record = workspace_store.create_project(req)
    if not record:
        raise HTTPException(status_code=404, detail="Associated generation job not found.")
    return ApiResponse(success=True, message="Project saved", data=record)


@router.get("/projects/{project_id}", response_model=ApiResponse[ProjectRecord])
def get_project(
    project_id: str,
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> ApiResponse[ProjectRecord]:
    record = workspace_store.get_project(project_id)
    if not record:
        raise HTTPException(status_code=404, detail="Project not found.")
    if not record.is_public and record.user_id and auth_user_id != record.user_id:
        raise HTTPException(status_code=403, detail="Access denied to another user's project.")
    return ApiResponse(success=True, message="Project details retrieved", data=record)


@router.patch("/projects/{project_id}", response_model=ApiResponse[ProjectRecord])
def update_project(
    project_id: str,
    req: ProjectUpdateRequest,
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> ApiResponse[ProjectRecord]:
    owner = require_user_id(auth_user_id)
    existing = workspace_store.get_project(project_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Project not found.")
    if existing.user_id and existing.user_id != owner:
        raise HTTPException(status_code=403, detail="Access denied to modify another user's project.")
    record = workspace_store.update_project(project_id, req)
    assert record is not None
    return ApiResponse(success=True, message="Project updated", data=record)


@router.post("/projects/{project_id}/duplicate", response_model=ApiResponse[ProjectRecord], status_code=201)
def duplicate_project(
    project_id: str,
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> ApiResponse[ProjectRecord]:
    owner = require_user_id(auth_user_id)
    record = workspace_store.duplicate_project(project_id, user_id=owner)
    if not record:
        raise HTTPException(status_code=404, detail="Project not found or access denied.")
    return ApiResponse(success=True, message="Project duplicated", data=record)


@router.delete("/projects/{project_id}", response_model=ApiResponse[dict])
def delete_project(
    project_id: str,
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> ApiResponse[dict]:
    owner = require_user_id(auth_user_id)
    existing = workspace_store.get_project(project_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Project not found.")
    if existing.user_id and existing.user_id != owner:
        raise HTTPException(status_code=403, detail="You do not have permission to delete this project.")
    workspace_store.delete_project(project_id)
    return ApiResponse(
        success=True,
        message="Project deleted",
        data={"deleted": True, "id": project_id},
    )


@router.get("/history", response_model=ApiResponse[List[HistoryEntry]])
def list_history(
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> ApiResponse[List[HistoryEntry]]:
    owner = require_user_id(auth_user_id)
    return ApiResponse(
        success=True,
        message="Generation history retrieved",
        data=workspace_store.list_history(user_id=owner),
    )


@router.get("/stats", response_model=ApiResponse[WorkspaceStats])
def get_workspace_stats(
    auth_user_id: Optional[str] = Depends(resolve_authenticated_user_id),
) -> ApiResponse[WorkspaceStats]:
    owner = require_user_id(auth_user_id)
    return ApiResponse(
        success=True,
        message="Workspace statistics retrieved",
        data=WorkspaceStats(**workspace_store.compute_stats(user_id=owner)),
    )


@router.post("/feedback", response_model=ApiResponse[FeedbackResponse], status_code=201)
def submit_feedback(request: Request, req: FeedbackRequest) -> ApiResponse[FeedbackResponse]:
    enforce_rate_limit(request, "feedback", 10, 300)
    created_at = datetime.now(timezone.utc).isoformat()
    entry_id = str(uuid.uuid4())
    workspace_store.save_feedback(
        {
            "id": entry_id,
            "name": req.name,
            "email": req.email,
            "category": req.category,
            "message": req.message,
            "created_at": created_at,
        }
    )
    return ApiResponse(
        success=True,
        message="Feedback recorded",
        data=FeedbackResponse(id=entry_id, status="received", created_at=created_at),
    )


@router.post("/maintenance/cleanup", response_model=ApiResponse[dict])
def cleanup_temp_files(
    max_age_hours: int = Query(24, ge=0, le=720),
    _: None = Depends(require_admin_access),
) -> ApiResponse[dict]:
    removed = workspace_store.cleanup_expired_uploads(max_age_seconds=max_age_hours * 3600)
    return ApiResponse(
        success=True,
        message="Temporary upload cleanup finished",
        data={"removed_directories": removed},
    )


@router.post("/maintenance/backup", response_model=ApiResponse[dict])
def trigger_workspace_backup(
    keep_last: int = Query(14, ge=1, le=90),
    _: None = Depends(require_admin_access),
) -> ApiResponse[dict]:
    result = create_daily_workspace_backup(keep_last=keep_last)
    return ApiResponse(
        success=True,
        message="Daily workspace backup completed",
        data=result,
    )
