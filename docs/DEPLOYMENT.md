# DepthForge Production Deployment & Security Guide

## 1. Required Production Environment Variables
Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`, setting:
- `DEPTHFORGE_ENV=production` (disables `/docs`, `/redoc`, and dev header bypass)
- `DEPTHFORGE_SIGNING_SECRET` (32+ byte random string for HMAC signed downloads)
- `DEPTHFORGE_ADMIN_API_KEY` (strong random secret protecting `/api/maintenance/*`)
- `DEPTHFORGE_FORCE_HTTPS=true` (behind TLS load balancer / reverse proxy)
- `DEPTHFORGE_CORS_ORIGINS=https://your-domain.com`
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- Never expose `SUPABASE_SERVICE_ROLE_KEY` in `frontend/.env`.

## 2. Database Lockdown
Run `database/migrations/001_initial_schema.sql` in Supabase SQL Editor. This enables Row Level Security, private storage buckets (`uploaded-images`, `generated-models`), and revokes direct `anon` table access.

## 3. Docker Compose Deployment
```bash
docker compose up --build -d
```
Place behind a TLS-terminating reverse proxy (Caddy, Cloudflare, Nginx + Certbot, or Render/Fly HTTPS) so all traffic uses HTTPS with HSTS enabled.

## 4. Automated Daily Backups
Schedule `backend/scripts/daily_backup.py` daily (cron or Task Scheduler), or invoke `POST /api/maintenance/backup` with `X-Admin-Key` header.
