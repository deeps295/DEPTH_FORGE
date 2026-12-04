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
