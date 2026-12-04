# DepthForge Shared API Contracts & Documentation (Section 27)

Base URL: `http://127.0.0.1:8000/api` (interactive OpenAPI docs at `/docs`).

## Standard API Response Envelope

All JSON endpoints return a consistent envelope:

```json
{
  "success": true,
  "message": "Descriptive status message",
  "data": { }
}
```

On validation, authorization, or inference errors:

```json
{
  "success": false,
  "message": "Human-readable error reason",
  "detail": "...",
  "data": null
}
```

## Shared Operations Contract

| Operation | Endpoint | Input | Output (`data`) |
| --- | --- | --- | --- |
| **Upload** | `POST /api/upload` | Multipart `file` (JPG/PNG/WEBP, `<=15 MB`, `>=32px`) | `image_id`, `original_url`, `width`, `height`, `size_bytes` |
| **Preprocess** | `POST /api/preprocess` | `file` or `image_id`, `remove_background`, optional `crop_*` | `job_id`, `preprocessed_url`, `mask_url`, `dominant_colors`, `material_estimate` |
| **Generate** | `POST /api/generate` | `file` or `image_id`, quality/color/format settings | `job_id`, `status`, `glb_url`, `obj_url`, `stl_url`, `stats`, `texture_info` |
| **Job Status** | `GET /api/generate/{job_id}` | Path `job_id` | Full job status, engine metadata, and mesh stats |
| **Save Project** | `POST /api/projects` | `job_id`, `title`, `description`, `category`, `is_public` | `id` (`project_id`), paths, and metadata |
| **Project CRUD** | `GET/PATCH/DELETE /api/projects/{project_id}`, `POST .../duplicate` | Authenticated owner (`Authorization: Bearer <jwt>`) | User-scoped project records (`403` cross-user isolation) |
| **Download** | `GET /api/download/{project_id}?fmt=glb\|obj\|stl` | `project_id` + JWT or HMAC `expires` & `sig` | Binary `FileResponse` model stream |
| **Signed URL** | `GET /api/download/{project_id}/signed-url` | `project_id`, `fmt` | Timed signed download `url` and `expires` |
| **History & Stats** | `GET /api/history`, `GET /api/stats` | Authenticated user | All `processing`/`completed`/`failed` attempts & real disk usage |
| **Health & Feedback** | `GET /api/health`, `POST /api/feedback` | Health check / `{name, email, category, message}` | Engine capabilities / feedback receipt |
