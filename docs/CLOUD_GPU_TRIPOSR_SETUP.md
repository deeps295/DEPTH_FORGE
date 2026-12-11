# TripoSR Cloud GPU Setup Guide

DepthForge integrates the official **VAST-AI-Research/TripoSR** engine (MIT License) through:
- `backend/app/ai/model_loader.py` (singleton model cache)
- `backend/app/ai/inference.py` (neutral-grey compositing, `TSR.from_pretrained`, `extract_mesh` vertex color / `xatlas` texture baking)
- `backend/app/ai/model_adapter.py` (`TripoSRModelAdapter`)

Because TripoSR requires **~6 GB CUDA VRAM** and compiled `torchmcubes`, CPU-only developer laptops automatically run DepthForge's CPU-compatible `DepthToMeshAdapter` instead of failing or faking TripoSR output.

## Deploying TripoSR on a Cloud GPU Host (RunPod / Lambda / AWS G5 / GCP L4)

1. **Provision GPU Instance**
   - Ubuntu 22.04, Python 3.10 or 3.11, NVIDIA GPU with >= 8 GB VRAM (e.g., T4 / L4 / RTX 3090 / A10G) and matching CUDA Toolkit (11.8 or 12.1).

2. **Install PyTorch + Backend Dependencies**
   ```bash
   python -m venv backend/.venv
   source backend/.venv/bin/activate
   pip install --upgrade pip setuptools
   pip install -r backend/requirements.txt
   pip install torch torchvision --index-url https://download.pytorch.org/whl/cu121
   ```

3. **Install TripoSR Dependencies**
   ```bash
   pip install omegaconf==2.3.0 einops==0.7.0 transformers==4.35.0 rembg huggingface-hub xatlas==0.0.9
   pip install git+https://github.com/tatsy/torchmcubes.git
   git clone https://github.com/VAST-AI-Research/TripoSR.git /opt/TripoSR
   export PYTHONPATH="/opt/TripoSR:$PYTHONPATH"
   ```

4. **Configure Environment & Start FastAPI**
   ```bash
   export DEPTHFORGE_ENGINE=triposr
   export TRIPOSR_MODEL_ID=stabilityai/TripoSR
   uvicorn main:app --app-dir backend --host 0.0.0.0 --port 8000
   ```

5. **Verify Active Engine**
   Call `GET /api/health` and confirm `gpu_available: true` and `triposr.available: true`.

---

## Option 2 — Connect Remote GPU Servers or Managed Cloud 3D APIs (`backend/.env`)

DepthForge supports **all three** full-360° neural 3D reconstruction paths in `backend/app/ai/model_adapter.py`:

1. **Remote TripoSR GPU Server (`TRIPOSR_REMOTE_URL`)**
   ```dotenv
   TRIPOSR_REMOTE_URL=https://your-gpu-host.example.com/api/reconstruct
   TRIPOSR_REMOTE_API_KEY=optional-bearer-token
   ```
2. **Remote TRELLIS / Hunyuan3D-2 Cloud GPU Server (`CLOUD_GPU_3D_URL`)**
   ```dotenv
   CLOUD_GPU_3D_URL=https://your-trellis-or-hunyuan-gpu.example.com/generate
   CLOUD_GPU_API_KEY=optional-bearer-token
   ```
3. **Managed Cloud 3D API (`tripo` | `meshy` | `fal`)**
   ```dotenv
   CLOUD_3D_API_PROVIDER=fal
   CLOUD_3D_API_KEY=your-provider-api-key
   CLOUD_3D_API_MODEL=fal-ai/trellis
   ```
   *(Supported providers: `tripo` for Tripo Platform OpenAPI, `meshy` for Meshy v1 Image-to-3D, and `fal` for `fal-ai/trellis` or `fal-ai/triposr`.)*
