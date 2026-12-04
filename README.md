# DepthForge

> **Transform Images Into Dimensions**  
> Turn ordinary images into immersive 3D creations with AI-powered reconstruction.

DepthForge is a complete full-stack AI-powered Image-to-3D creative platform featuring a React + TypeScript + Three.js studio frontend, a Python FastAPI + OpenCV + Trimesh reconstruction backend with modular TripoSR (`VAST-AI-Research/TripoSR`) and CPU Depth-to-Mesh adapters, and Supabase PostgreSQL / Auth / private Storage integration.

## Key Features
- **Public Showcase & Interactive Playground**: Split-screen hero with mouse-parallax 3D showcase, Bento capabilities grid, 4-step workflow, categorized 3D Gallery, and Three.js Playground.
- **Three-Panel AI Studio (`/app/studio`)**: Drag-and-drop JPG/PNG upload (original file preserved untouched), background removal, framing crop, quality presets, colour & texture preservation (`1024×512` UV atlas + PBR material), real-time Three.js viewer, and **Colour Comparison** with genuinely computed Bhattacharyya similarity.
- **Asset Management & Audit History**: Per-user My Projects (Grid/List, Search/Sort/Filter, Rename, Duplicate, Delete confirmation), Project Details, 3D Gallery, Generation History (`processing`, `completed`, `failed` with View/Download/Retry), Settings (`Light`/`Dark`/`System`), and Help & Support (FAQ accordion + Feedback).
- **Multi-Format Export**: GLB (primary with embedded UV texture & PBR materials), OBJ, and STL via authenticated/signed download endpoints.

## Project Structure

- `frontend/` — React 18, Vite, TypeScript, Tailwind CSS, Framer Motion, React Router, Three.js / React Three Fiber / Drei, Axios, Supabase JS.
- `backend/` — Python 3.11, FastAPI, Uvicorn, Pydantic, Pillow, OpenCV, Trimesh, SciPy (`app/ai/`, `app/api/`, `app/services/`, `app/utils/`).
- `database/migrations/001_initial_schema.sql` — Supabase PostgreSQL schema (`profiles`, `projects`, `generation_jobs`, `generation_history`), RLS policies, and private buckets (`uploaded-images`, `generated-models`).
- `docs/` — Design specification, architecture Mermaid diagram, API documentation, setup guide, Cloud GPU TripoSR guide, presentation guide, and verified demo sample outputs (`docs/demo_samples/`).

## Quick Start

### 1. Backend (FastAPI + 3D Reconstruction)
```powershell
backend\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```
API Health & Swagger Docs: `http://127.0.0.1:8000/api/health` and `http://127.0.0.1:8000/docs`

### 2. Frontend (React + Vite + Three.js)
```powershell
npm run dev --prefix frontend
```
Open: `http://127.0.0.1:5173`

## Automated Tests & Build
- **Backend tests**: `backend\.venv\Scripts\python.exe -m pytest backend\tests -v`
- **Frontend tests**: `npm run test --prefix frontend`
- **Frontend build**: `npm run build --prefix frontend`

## Known Limitations
- Single-image reconstruction infers hidden rear surfaces and unseen geometry from visible front cues.
- TripoSR requires an NVIDIA CUDA GPU (~6 GB VRAM); on CPU-only hosts, DepthForge transparently runs its CPU Depth-to-Mesh PBR pipeline (see [CLOUD_GPU_TRIPOSR_SETUP.md](docs/CLOUD_GPU_TRIPOSR_SETUP.md)).
