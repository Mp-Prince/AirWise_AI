"""Application settings loaded from backend/.env via python-dotenv (never committed)."""
from dataclasses import dataclass
from functools import lru_cache
import os
from pathlib import Path

from dotenv import load_dotenv

# Explicitly load backend/.env regardless of working directory (OS env takes precedence)
BACKEND_ENV = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=BACKEND_ENV)


@dataclass(frozen=True)
class Settings:
    APP_NAME: str
    APP_ENV: str
    API_V1_PREFIX: str
    DATABASE_URL: str
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int
    REFRESH_TOKEN_EXPIRE_DAYS: int
    CORS_ORIGINS: str

    # External providers — keys stay server-side only (Phase 3+)
    OPENAQ_API_KEY: str = ""
    GEOCODING_API_KEY: str = ""
    OPENWEATHERMAP_API_KEY: str = ""
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "gemini-3-flash-preview"
    EMBEDDING_API_KEY: str = ""
    ASSISTANT_RATE_LIMIT_PER_MINUTE: int = 20

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    load_dotenv(dotenv_path=BACKEND_ENV)
    return Settings(
        APP_NAME=os.getenv("APP_NAME", "AirWise AI"),
        APP_ENV=os.getenv("APP_ENV", "development"),
        API_V1_PREFIX=os.getenv("API_V1_PREFIX", "/api/v1"),
        DATABASE_URL=os.getenv("DATABASE_URL", ""),
        SECRET_KEY=os.getenv("SECRET_KEY", ""),
        ACCESS_TOKEN_EXPIRE_MINUTES=int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")),
        REFRESH_TOKEN_EXPIRE_DAYS=int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7")),
        CORS_ORIGINS=os.getenv("CORS_ORIGINS", "*"),
        OPENAQ_API_KEY=os.getenv("OPENAQ_API_KEY", ""),
        GEOCODING_API_KEY=os.getenv("GEOCODING_API_KEY", ""),
        OPENWEATHERMAP_API_KEY=os.getenv("OPENWEATHERMAP_API_KEY", ""),
        LLM_API_KEY=os.getenv("LLM_API_KEY", ""),
        LLM_MODEL=os.getenv("LLM_MODEL", "gemini-3-flash-preview"),
        EMBEDDING_API_KEY=os.getenv("EMBEDDING_API_KEY", ""),
        ASSISTANT_RATE_LIMIT_PER_MINUTE=int(os.getenv("ASSISTANT_RATE_LIMIT_PER_MINUTE", "20")),
    )
