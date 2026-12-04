"""Local JSON + file workspace persistence for DepthForge projects and generation history."""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional

from app.config import settings
from app.schemas import HistoryEntry, MeshDimensions, ProjectCreateRequest, ProjectRecord, ProjectUpdateRequest


class WorkspaceStore:
    """Thread-safe-enough single-process JSON index backed by local disk storage."""

    def __init__(self) -> None:
        self.base_dir: Path = settings.storage_path
        self.jobs_file: Path = self.base_dir / "workspace" / "jobs.json"
        self.projects_file: Path = self.base_dir / "workspace" / "projects.json"
        self.history_file: Path = self.base_dir / "workspace" / "history.json"
        self.feedback_file: Path = self.base_dir / "workspace" / "feedback.json"
        self._ensure_files()

    def _ensure_files(self) -> None:
        for file_path in (self.jobs_file, self.projects_file, self.history_file, self.feedback_file):
            if not file_path.exists():
                file_path.write_text("[]", encoding="utf-8")

    def _read_list(self, path: Path) -> List[Dict]:
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            return data if isinstance(data, list) else []
        except Exception:
            return []

    def _write_list(self, path: Path, items: List[Dict]) -> None:
        path.write_text(json.dumps(items, indent=2), encoding="utf-8")

    def save_job(self, job_payload: Dict) -> None:
        jobs = self._read_list(self.jobs_file)
        jobs = [j for j in jobs if j.get("job_id") != job_payload.get("job_id")]
        jobs.insert(0, job_payload)
        self._write_list(self.jobs_file, jobs[:200])

    def update_job(self, job_id: str, **fields) -> Optional[Dict]:
        jobs = self._read_list(self.jobs_file)
        updated = None
        for idx, job in enumerate(jobs):
            if job.get("job_id") == job_id:
                job.update(fields)
                jobs[idx] = job
                updated = job
                break
        if updated is not None:
            self._write_list(self.jobs_file, jobs)
        return updated

    def cleanup_expired_uploads(self, max_age_seconds: int = 86400) -> int:
        """Remove temporary uploaded directories older than max_age_seconds."""
        import shutil
        import time

        uploads_dir = self.base_dir / "uploads"
        if not uploads_dir.exists():
            return 0
        now = time.time()
        removed = 0
        for child in uploads_dir.iterdir():
            if child.is_dir():
                try:
                    age = now - child.stat().st_mtime
                    if age >= max_age_seconds:
                        shutil.rmtree(child, ignore_errors=True)
                        removed += 1
                except Exception:
                    continue
        return removed

    def get_job(self, job_id: str) -> Optional[Dict]:
        for job in self._read_list(self.jobs_file):
            if job.get("job_id") == job_id:
                return job
        return None

    def append_history(self, entry: HistoryEntry) -> HistoryEntry:
        history = self._read_list(self.history_file)
        history = [h for h in history if h.get("id") != entry.id]
        history.insert(0, entry.model_dump())
        self._write_list(self.history_file, history[:300])
        return entry

    def update_history(self, entry_id: str, **fields) -> Optional[HistoryEntry]:
        history = self._read_list(self.history_file)
        updated: Optional[HistoryEntry] = None
        for idx, item in enumerate(history):
            if item.get("id") == entry_id:
                item.update(fields)
                history[idx] = item
                updated = HistoryEntry(**item)
                break
        if updated:
            self._write_list(self.history_file, history)
        return updated

    def list_history(self, user_id: Optional[str] = None) -> List[HistoryEntry]:
        items = [HistoryEntry(**item) for item in self._read_list(self.history_file)]
        if user_id:
            return [h for h in items if h.user_id == user_id]
        return items

    def create_project(self, req: ProjectCreateRequest) -> Optional[ProjectRecord]:
        job = self.get_job(req.job_id)
        if not job:
            return None

        now = datetime.now(timezone.utc).isoformat()
        stats = job.get("stats", {})
        dims = stats.get("dimensions", {"width": 1.0, "height": 1.0, "depth": 0.4})
        record = ProjectRecord(
            id=str(uuid.uuid4()),
            user_id=req.user_id,
            title=req.title,
            description=req.description,
            category=req.category,
            status="completed",
            engine_used=job.get("engine_executed", "depth_mesh"),
            source_image_url=job["original_url"],
            preprocessed_image_url=job["preprocessed_url"],
            depth_map_url=job["depth_map_url"],
            glb_url=job["glb_url"],
            obj_url=job.get("obj_url"),
            stl_url=job.get("stl_url"),
            vertex_count=int(stats.get("vertex_count", 0)),
            face_count=int(stats.get("face_count", 0)),
            dimensions=MeshDimensions(**dims),
            is_public=req.is_public,
            created_at=now,
        )
        projects = self._read_list(self.projects_file)
        projects.insert(0, record.model_dump())
        self._write_list(self.projects_file, projects)
        return record

    def duplicate_project(self, project_id: str, user_id: Optional[str] = None) -> Optional[ProjectRecord]:
        projects = self._read_list(self.projects_file)
        for item in projects:
            if item.get("id") == project_id:
                if user_id and item.get("user_id") != user_id:
                    return None
                dup = dict(item)
                dup["id"] = str(uuid.uuid4())
                dup["title"] = f"{item.get('title', 'Project')} (Copy)"
                dup["is_public"] = False
                dup["created_at"] = datetime.now(timezone.utc).isoformat()
                projects.insert(0, dup)
                self._write_list(self.projects_file, projects)
                return ProjectRecord(**dup)
        return None

    def list_projects(self, user_id: Optional[str] = None, public_only: bool = False) -> List[ProjectRecord]:
        items = [ProjectRecord(**item) for item in self._read_list(self.projects_file)]
        if public_only:
            return [p for p in items if p.is_public]
        if user_id:
            return [p for p in items if p.user_id == user_id]
        return items

    def get_project(self, project_id: str) -> Optional[ProjectRecord]:
        for item in self._read_list(self.projects_file):
            if item.get("id") == project_id:
                return ProjectRecord(**item)
        return None

    def update_project(self, project_id: str, req: ProjectUpdateRequest) -> Optional[ProjectRecord]:
        projects = self._read_list(self.projects_file)
        updated: Optional[ProjectRecord] = None
        for idx, item in enumerate(projects):
            if item.get("id") == project_id:
                if req.title is not None:
                    item["title"] = req.title
                if req.description is not None:
                    item["description"] = req.description
                if req.category is not None:
                    item["category"] = req.category
                if req.is_public is not None:
                    item["is_public"] = req.is_public
                projects[idx] = item
                updated = ProjectRecord(**item)
                break
        if updated:
            self._write_list(self.projects_file, projects)
        return updated

    def delete_project(self, project_id: str) -> bool:
        projects = self._read_list(self.projects_file)
        filtered = [p for p in projects if p.get("id") != project_id]
        if len(filtered) == len(projects):
            return False
        self._write_list(self.projects_file, filtered)
        return True

    def compute_stats(self, user_id: Optional[str] = None) -> Dict[str, int]:
        projects = self.list_projects(user_id=user_id)
        history = self.list_history(user_id=user_id)
        completed = [h for h in history if h.status == "completed"]

        # Measure real bytes stored for the user's jobs on disk
        job_ids = {h.job_id for h in history}
        models_dir = self.base_dir / "models"
        storage_bytes = 0
        if models_dir.exists():
            for jid in job_ids:
                job_path = models_dir / jid
                if job_path.is_dir():
                    for f in job_path.iterdir():
                        if f.is_file():
                            storage_bytes += f.stat().st_size

        return {
            "total_projects": len(projects),
            "models_generated": len(history),
            "completed_generations": len(completed),
            "storage_used_bytes": storage_bytes,
        }

    def save_feedback(self, payload: Dict) -> Dict:
        items = self._read_list(self.feedback_file)
        items.insert(0, payload)
        self._write_list(self.feedback_file, items[:500])
        return payload


workspace_store = WorkspaceStore()
