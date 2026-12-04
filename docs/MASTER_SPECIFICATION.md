# DepthForge — Master Specification

## Identity
- **Website Name**: DepthForge
- **Tagline**: *Transform Images Into Dimensions*
- **Product Description**: *Turn ordinary images into immersive 3D creations with AI-powered reconstruction.*
- **Architecture**: Separated React + Vite + TypeScript + Three.js (`frontend/`) and Python + FastAPI + OpenCV + Trimesh + TripoSR (`backend/`), backed by Supabase PostgreSQL + Auth + Private Storage (`database/migrations/001_initial_schema.sql`).

## Core Design System (Section 4)
- **Colour Palette (70 / 20 / 10)**:
  - Pearl White (`#F8FAFC`) — ~70% primary surface & background
  - Ink Navy (`#0F172A`) — ~20% structural typography, headers, footer
  - Electric Coral (`#FF6B6B`) — ~10% primary CTAs, active navigation, highlights
- **Visual Language**: `Inter` typography, 20–24px rounded glass cards, pill buttons, layered corner navy gradient blobs, 5–8 translucent floating glass spheres, cursor spotlight, Framer Motion animations with `prefers-reduced-motion` support.

## Core Routes (Section 6)
- **Public**: `/`, `/features`, `/gallery`, `/community`, `/pricing`, `/about`, `/login`, `/signup`, `/forgot-password`
- **Authenticated (Protected)**: `/app`, `/app/studio`, `/app/projects`, `/app/projects/:id`, `/app/gallery`, `/app/history`, `/app/settings`, `/app/help`

## Core Capabilities & Standards (Sections 7–33)
- **Public Landing Page**: Floating shrinking pill navbar, split-screen hero with mouse-parallax 3D showcase, conversion card (*"Same Image. A New Dimension."*), trust statement, Bento features (marking upcoming items honestly), 4-step *How It Works*, Showcase, Interactive 3D Playground, CTA, Ink Navy footer.
- **Authentication**: Supabase Auth + honest salted `PBKDF2` Local Preview Auth fallback (never plaintext passwords).
- **AI Studio (3-Panel + Action Bar)**:
  - Image input (`JPG`/`PNG`, `<= 15 MB`, `>= 32px`), original preservation, background removal, framing crop, reset preprocessing, comparison view, quality presets, colour preservation, and output format (`GLB`, `OBJ`, `STL`).
  - Interactive Three.js `ModelViewer` with loading indicator, ErrorBoundary, `<Bounds>` camera fitting, rotate, zoom, reset, fullscreen, grid, in-place wireframe, and default textured/original-colour rendering.
  - Model information panel with real k-means dominant/secondary colours, surface finish estimate, dimensions, vertex/face counts, watertight/normal checks, and single-image limitation disclosure.
- **Colour & Texture Preservation + Comparison**: Edge-padded `1024×512` UV texture atlas + PBR `PBRMaterial` embedded in GLB, plus side-by-side `ColourComparisonPanel` computing genuinely calculated Bhattacharyya foreground colour histogram similarity (`Estimated Colour Similarity`).
- **AI Engine & TripoSR**: Inspected `VAST-AI-Research/TripoSR`; modular `backend/app/ai/` (`model_loader.py`, `inference.py`, `model_adapter.py`); non-blocking `ThreadPoolExecutor` + persistent job tracking (`async_mode`), and documented cloud GPU setup (`docs/CLOUD_GPU_TRIPOSR_SETUP.md`).
- **Workspace Management**: Per-user My Projects (Grid/List, Search/Sort/Filter, Rename, Duplicate, Delete confirmation), 3D Gallery, Generation History (`processing`, `completed`, `failed` with View/Download/Retry), Settings (7 sections, `Light`/`Dark`/`System`), and Help & Support (FAQ accordion + Feedback form).
- **Shared API Contracts & Security**: Consistent `{ success, message, data }` envelope, server-side Supabase JWT verification, HMAC signed downloads, RLS policies, private storage buckets (`uploaded-images`, `generated-models`), and Git branch structure (`main`, `develop`, `feature/*`).
