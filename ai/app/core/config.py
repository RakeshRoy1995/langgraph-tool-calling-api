"""All configuration in one typed place. Values come from env vars or ai/.env."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]  # the ai/ folder


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # App
    app_name: str = "Commerce Api"
    log_level: str = "INFO"
    host: str = "127.0.0.1"
    port: int = 8000

    # LLM
    ollama_model: str = "qwen2.5:7b"
    ollama_base_url: str = "http://localhost:11434"
    llm_temperature: float = 0.0

    # Conversation memory
    checkpointer: Literal["redis", "memory"] = "redis"
    redis_url: str = "redis://localhost:6379/0"
    checkpoint_ttl_minutes: int = 60 * 24 * 7  # forget idle threads after 7 days; 0 = never
    # Only the most recent messages are sent to the model; the full history stays stored.
    max_history_tokens: int = 3000

    # Products backend (required: must be set in the env or ai/.env)
    products_api_url: str
    products_details_api_url: str
    products_currency_code: str = "BDT"
    products_app_code: str = "ilyn-bd"
    http_timeout: float = 15.0


@lru_cache
def get_settings() -> Settings:
    return Settings()
