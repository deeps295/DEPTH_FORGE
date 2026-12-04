# DepthForge System Architecture

## High-Level Architecture Diagram

```mermaid
flowchart LR
  User["Creator Browser (React + Vite + TypeScript)"]
  R3F["Three.js / R3F ModelViewer"]
  Auth["Supabase Auth / Local PBKDF2 Preview"]
  API["FastAPI Backend (backend/main.py)"]
  Prep["Stage A-B: Pillow + OpenCV + rembg"]
  AI["Stage C: TripoSR (CUDA GPU) / Depth-to-Mesh (CPU)"]
  Mesh["Stage D-F: Trimesh UV Atlas + GLB/OBJ/STL"]
  DB["Supabase PostgreSQL + RLS + Private Storage"]

  User --> R3F
  User --> Auth
  User -->|"JWT / Signed URLs"| API
  API --> Prep --> AI --> Mesh
  API --> DB
```

## AI & 3D Pipeline
1. **Stage A/B (`image_processor.py`)**: Validates format, size (`<=15 MB`), and dimensions (`32–8192px`); preserves untouched `original.png`; applies EXIF correction, optional framing crop, segmentation (`rembg` or OpenCV GrabCut), dominant/secondary color k-means analysis, and edge-padded `1024×512` UV texture atlas creation.
2. **Stage C/D/E (`model_adapter.py`, `mesh_builder.py`, `ai/`)**: Executes `VAST-AI-Research/TripoSR` when CUDA GPU & `tsr` are installed, or DepthForge's CPU Depth-to-Mesh PBR pipeline, exporting GLB, OBJ, and STL with explicit normal/watertight/volume checks.
