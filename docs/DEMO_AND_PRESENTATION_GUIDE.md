# DepthForge — Final Demo & Presentation Guide

## 1. Live Demonstration Flow (5–7 Minutes)
1. **Public Landing Page (`/`)**: Highlight Pearl White (`#F8FAFC`), Ink Navy (`#0F172A`), and Electric Coral (`#FF6B6B`) visual identity, floating pill navbar, interactive mouse-parallax hero 3D model, and Three.js Playground.
2. **Authentication (`/signup`, `/login`)**: Show account creation/login with validation, session persistence, and route protection redirecting unauthenticated users away from `/app/*`.
3. **Dashboard (`/app`)**: Show real database/disk-backed statistics (`Total Projects`, `Models Generated`, `Completed Generations`, `Storage Used`) and collapsible sidebar + topbar.
4. **AI Studio (`/app/studio`)**:
   - Upload a photo (or load the Studio sample image).
   - Toggle Background Removal, Crop framing, and Original vs Preprocessed comparison.
   - Generate a 3D model -> inspect **GLB** in default Textured View, toggle Wireframe (preserving original materials), Grid, Fullscreen, and **Colour Comparison** (`Estimated Colour Similarity`).
   - Save Project to Workspace and download `.glb`, `.obj`, `.stl`.
5. **Workspace Pages (`/app/projects`, `/app/gallery`, `/app/history`, `/app/settings`, `/app/help`)**:
   - Demonstrate Grid/List view, Rename, Duplicate, Delete confirmation, 3D Gallery filtering, Failed + Completed History entries with Retry, `Light / Dark / System` themes, and FAQ/Feedback form.

## 2. Presentation (PPT) Slide Structure
1. **Title**: DepthForge — *Transform Images Into Dimensions*
2. **Problem & Motivation**: Barriers in traditional 3D modeling for students, makers, and product developers.
3. **System Architecture**: React/Three.js + FastAPI + Modular AI Adapters + Supabase PostgreSQL/RLS.
4. **Design System**: 70/20/10 Pearl White, Ink Navy, Electric Coral & Framer Motion UX.
5. **Preprocessing & Colour Preservation**: Stage A–F pipeline (k-means palette, edge-padded `1024×512` UV atlas, PBR material hints).
6. **AI Engine & TripoSR Integration**: Official `VAST-AI-Research/TripoSR` inspection, singleton loader, and honest CPU fallback.
7. **3D Mesh Processing & Interactive Viewer**: Trimesh validation, GLB/OBJ/STL export, Three.js `ModelViewer`, and Colour Comparison.
8. **Security & Database Design**: Server-side JWT checks, HMAC signed downloads, RLS policies, private buckets.
9. **Sample Reconstructions**: Generated outputs in `docs/demo_samples/` (Camera, Chair, Sneaker, Bottle).
10. **Known Limitations & Future Scope**.

## 3. Known Limitations
- **Single-Image Constraints**: Hidden rear surfaces, unseen geometry, and exact physical reflectance cannot be recovered with certainty from a single photograph.
- **CPU-Only Hosts**: Without an NVIDIA CUDA GPU (~6 GB VRAM) and compiled `torchmcubes`, TripoSR is marked unavailable and DepthForge executes its CPU Depth-to-Mesh PBR pipeline transparently.
- **Local Preview Auth Mode**: When Supabase `.env` keys are omitted, authentication falls back to salted `PBKDF2` local session storage.

## 4. Future Scope
- Multi-view image reconstruction for full 360° geometric fidelity.
- WebXR / USDZ Augmented Reality spatial preview on supported mobile browsers.
- Real-time team collaboration folders and model annotations.
- Cloud GPU worker queue for asynchronous high-resolution TripoSR texture baking.
