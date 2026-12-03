import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


def _parse_model_chain(raw: str, fallback: List[str]) -> List[str]:
    """Parse a comma-separated model chain into an ordered list of non-empty model IDs."""
    parsed = [item.strip() for item in (raw or "").split(",") if item.strip()]
    return parsed or list(fallback)


DEFAULT_VISION_MODELS = "gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite"
DEFAULT_FAST_MODELS = "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.8-flash"


class Settings(BaseSettings):
    app_env: str = "development"

    supabase_url: str
    supabase_publishable_key: str
    supabase_secret_key: str
    supabase_jwks_url: str
    gemini_api_key: str = ""
    gemini_vision_models: str = DEFAULT_VISION_MODELS
    gemini_fast_models: str = DEFAULT_FAST_MODELS

    langfuse_public_key: str = ""
    langfuse_secret_key: str = ""
    langfuse_host: str = "https://us.cloud.langfuse.com"
    langfuse_base_url: str = "https://us.cloud.langfuse.com"

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
    )

    @property
    def vision_model_chain(self) -> List[str]:
        return _parse_model_chain(
            self.gemini_vision_models,
            DEFAULT_VISION_MODELS.split(","),
        )

    @property
    def fast_model_chain(self) -> List[str]:
        return _parse_model_chain(
            self.gemini_fast_models,
            DEFAULT_FAST_MODELS.split(","),
        )


settings = Settings()

# Ensure Langfuse environment variables are set for SDK auto-discovery
if settings.langfuse_public_key:
    os.environ["LANGFUSE_PUBLIC_KEY"] = settings.langfuse_public_key
if settings.langfuse_secret_key:
    os.environ["LANGFUSE_SECRET_KEY"] = settings.langfuse_secret_key
host = settings.langfuse_host or settings.langfuse_base_url
if host:
    os.environ["LANGFUSE_HOST"] = host
    os.environ["LANGFUSE_BASE_URL"] = host
