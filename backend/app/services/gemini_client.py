"""Shared Google GenAI client singleton and multi-model failover cascade helper."""

import asyncio
import logging
import os
import time
from typing import Any, List, Optional, Tuple

from google import genai

from app.core.config import settings

logger = logging.getLogger(__name__)

_gemini_client: Optional[genai.Client] = None

_PERMANENT_AUTH_CODES = {400, 401, 403}
_TRANSIENT_CODES = {429, 503}


def get_gemini_client() -> Optional[genai.Client]:
    """Return a cached Google GenAI client if an API key is configured."""
    global _gemini_client
    api_key = settings.gemini_api_key or os.getenv("GEMINI_API_KEY")
    if not api_key:
        return None
    if _gemini_client is None:
        try:
            _gemini_client = genai.Client(api_key=api_key)
        except Exception as exc:
            logger.warning("Failed to initialize Google GenAI client: %s", exc)
            _gemini_client = None
    return _gemini_client


def _classify_error(exc: Exception) -> str:
    """
    Classify Gemini API errors into:
    - 'permanent': bad request or auth error (fail fast)
    - 'not_found': unsupported/unavailable model ID (skip immediately to next model)
    - 'transient': overload / rate limit (retry with brief backoff, then failover)
    - 'failover': other error worth failing over to the next model
    """
    code = getattr(exc, "code", None)
    status_str = str(getattr(exc, "status", "") or "").upper()
    msg_str = str(getattr(exc, "message", "") or "").upper()
    full_upper = f"{status_str} {msg_str} {str(exc)}".upper()

    if code in _PERMANENT_AUTH_CODES:
        return "permanent"
    if code == 404 or "NOT_FOUND" in full_upper or "NOT FOUND" in full_upper:
        return "not_found"
    if code in _TRANSIENT_CODES or "UNAVAILABLE" in full_upper or "RESOURCE_EXHAUSTED" in full_upper:
        return "transient"
    return "failover"


def generate_with_fallback(
    *,
    contents: Any,
    models: Optional[List[str]] = None,
    config: Any = None,
    max_attempts_per_model: int = 2,
    retry_delay_seconds: float = 0.8,
    client: Optional[Any] = None,
) -> Tuple[Any, str]:
    """
    Execute ``models.generate_content`` across an ordered failover chain.

    Returns ``(response, model_used)`` for the first model that succeeds.
    Retries transient 429/503/UNAVAILABLE/RESOURCE_EXHAUSTED errors up to
    ``max_attempts_per_model`` before advancing to the next model. Fails fast on
    400/401/403 errors; advances immediately to the next model on 404 NOT_FOUND.
    """
    active_client = client if client is not None else get_gemini_client()
    if active_client is None:
        raise RuntimeError("Gemini client is not initialized (missing GEMINI_API_KEY).")

    model_chain = [m.strip() for m in (models or settings.fast_model_chain) if m and m.strip()]
    if not model_chain:
        raise ValueError("Model failover chain cannot be empty.")

    last_error: Optional[Exception] = None

    for model_name in model_chain:
        for attempt in range(1, max(1, max_attempts_per_model) + 1):
            try:
                kwargs: dict[str, Any] = {
                    "model": model_name,
                    "contents": contents,
                }
                if config is not None:
                    kwargs["config"] = config
                response = active_client.models.generate_content(**kwargs)
                return response, model_name
            except Exception as exc:
                last_error = exc
                kind = _classify_error(exc)

                if kind == "permanent":
                    logger.error("Gemini permanent error on model %s: %s", model_name, exc)
                    raise

                if kind == "not_found":
                    logger.warning(
                        "Gemini model %s not found (404); moving to next fallback model.",
                        model_name,
                    )
                    break

                if kind == "transient" and attempt < max_attempts_per_model:
                    logger.warning(
                        "Gemini transient error on model %s (attempt %d/%d): %s; retrying in %.1fs.",
                        model_name,
                        attempt,
                        max_attempts_per_model,
                        exc,
                        retry_delay_seconds,
                    )
                    if retry_delay_seconds > 0:
                        time.sleep(retry_delay_seconds)
                    continue

                logger.warning(
                    "Gemini model %s exhausted (%s); advancing to next fallback model.",
                    model_name,
                    exc,
                )
                break

    if last_error is not None:
        raise last_error
    raise RuntimeError("All configured Gemini models failed without returning a response.")


async def agenerate_with_fallback(
    *,
    contents: Any,
    models: Optional[List[str]] = None,
    config: Any = None,
    max_attempts_per_model: int = 2,
    retry_delay_seconds: float = 0.8,
    client: Optional[Any] = None,
) -> Tuple[Any, str]:
    """Async wrapper for ``generate_with_fallback`` safe for FastAPI async handlers."""
    return await asyncio.to_thread(
        generate_with_fallback,
        contents=contents,
        models=models,
        config=config,
        max_attempts_per_model=max_attempts_per_model,
        retry_delay_seconds=retry_delay_seconds,
        client=client,
    )
