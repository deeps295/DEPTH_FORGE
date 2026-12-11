from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(BACKEND_ROOT / ".env"), ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    depthforge_env: str = "development"
    depthforge_host: str = "127.0.0.1"
    depthforge_port: int = 8000
    depthforge_cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    depthforge_storage_dir: str = "./storage"
    depthforge_engine: str = "auto"  # auto | triposr | neural_gpu | cloud_api | depth_mesh
    triposr_model_id: str = "stabilityai/TripoSR"
    triposr_remote_url: str = ""
    triposr_remote_api_key: str = ""
    cloud_gpu_3d_url: str = ""
    cloud_gpu_api_key: str = ""
    cloud_3d_api_provider: str = ""  # tripo | meshy | fal
    cloud_3d_api_key: str = ""
    cloud_3d_api_model: str = "fal-ai/trellis"
    max_upload_mb: int = 15

    # Security & hardening settings (supply via environment variables in production)
    depthforge_signing_secret: str = ""
    depthforge_admin_api_key: str = ""
    depthforge_force_https: bool = False
    depthforge_login_rate_limit: int = 5
    depthforge_login_window_seconds: int = 300

    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_anon_key: str = ""

    @property
    def is_production(self) -> bool:
        return self.depthforge_env.lower().strip() == "production"

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [origin.strip() for origin in self.depthforge_cors_origins.split(",") if origin.strip()]
        if self.is_production:
            return [o for o in origins if o != "*"]
        return origins

    @property
    def storage_path(self) -> Path:
        base = Path(self.depthforge_storage_dir)
        if not base.is_absolute():
            base = Path(__file__).resolve().parent.parent / base
        base.mkdir(parents=True, exist_ok=True)
        (base / "uploads").mkdir(parents=True, exist_ok=True)
        (base / "models").mkdir(parents=True, exist_ok=True)
        (base / "workspace").mkdir(parents=True, exist_ok=True)
        (base / "backups").mkdir(parents=True, exist_ok=True)
        return base


settings = Settings()
