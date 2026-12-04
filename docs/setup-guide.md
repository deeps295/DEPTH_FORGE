# DepthForge Setup Guide

## Prerequisites
- Node.js `>= 20` and npm
- Python `3.11`
- Optional: Supabase project (for cloud Auth, PostgreSQL, and private storage buckets)
- Optional: NVIDIA CUDA GPU >= 6 GB VRAM (see `docs/CLOUD_GPU_TRIPOSR_SETUP.md` for TripoSR)

## 1. Backend Setup
```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
copy backend\.env.example backend\.env
backend\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

## 2. Frontend Setup
```powershell
npm install --prefix frontend
copy frontend\.env.example frontend\.env
npm run dev --prefix frontend
```

## 3. Supabase Database Migration
1. Open your Supabase project SQL Editor.
2. Execute `database/migrations/001_initial_schema.sql` (creates `profiles`, `projects`, `generation_jobs`, `generation_history`, RLS policies, and private buckets `uploaded-images` / `generated-models`).
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `frontend/.env` (never put `SUPABASE_SERVICE_ROLE_KEY` in frontend files).
4. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `backend/.env` for server-side JWT validation.
