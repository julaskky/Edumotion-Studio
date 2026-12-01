
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "EduMotion Studio"
    APP_ENV: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"

    # Database
    DATABASE_URL: str = (
        "postgresql+psycopg://edumotion_user:change_this_password"
        "@localhost:5433/edumotion"
    )

    # Redis
    REDIS_URL: str = "redis://localhost:6380/0"

    # Frontend / CORS
    CORS_ORIGINS: str = "http://localhost:5173"

    # Local AI / Ollama
    OLLAMA_BASE_URL: str = "http://127.0.0.1:11434"
    OLLAMA_MODEL: str = "llama3.1:8b"

    # Authentication
    SECRET_KEY: str = "replace-this-with-a-long-random-secret"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24

    # File storage
    STORAGE_DIR: Path = PROJECT_ROOT / "storage"

    # --------------------------------------------------
    # Stage 7: Visual Production
    # --------------------------------------------------

    # Supported providers:
    # none, openai, stability, comfyui
    IMAGE_PROVIDER: str = "none"

    # OpenAI image generation
    OPENAI_API_KEY: str | None = None
    OPENAI_IMAGE_MODEL: str = "gpt-image-1"

    # Stability AI image generation
    STABILITY_API_KEY: str | None = None
    STABILITY_API_URL: str = (
        "https://api.stability.ai/v2beta/stable-image/generate/ultra"
    )

    # Local ComfyUI image generation
    COMFYUI_BASE_URL: str = "http://127.0.0.1:8188"
    COMFYUI_WORKFLOW_PATH: Path | None = None

    # Image generation and upload limits
    IMAGE_GENERATION_TIMEOUT: int = 300
    IMAGE_MAX_UPLOAD_MB: int = 15

    # Pydantic settings configuration
    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.CORS_ORIGINS.split(",")
            if origin.strip()
        ]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
