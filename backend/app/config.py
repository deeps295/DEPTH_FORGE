from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    depthforge_env: str = "development"
    depthforge_host: str = "127.0.0.1"
    depthforge_port: int = 8000
    depthforge_cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    depthforge_storage_dir: str = "./storage"
    depthforge_engine: str = "auto"  # auto | triposr | neural_depth | geometric_depth
    triposr_model_id: str = "stabilityai/TripoSR"
    max_upload_mb: int = 15

    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_anon_key: str = ""

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.depthforge_cors_origins.split(",") if origin.strip()]

    @property
    def storage_path(self) -> Path:
        base = Path(self.depthforge_storage_dir)
        if not base.is_absolute():
            base = Path(__file__).resolve().parent.parent / base
        base.mkdir(parents=True, exist_ok=True)
        (base / "uploads").mkdir(parents=True, exist_ok=True)
        (base / "models").mkdir(parents=True, exist_ok=True)
        (base / "workspace").mkdir(parents=True, exist_ok=True)
        return base


settings = Settings()
