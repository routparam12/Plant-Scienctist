import asyncio
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from google.genai import errors

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.config import Settings
from app.services.gemini_client import generate_with_fallback
from app.voice_module.plant_advisor import (
    _match_fast_greeting_or_thanks,
    get_plant_diagnosis,
    get_structured_plant_advisory,
)


def _make_fake_client(handler):
    models_ns = SimpleNamespace(generate_content=handler)
    return SimpleNamespace(models=models_ns)


def test_settings_model_chain_parsing():
    cfg = Settings(
        supabase_url="https://example.supabase.co",
        supabase_publishable_key="pub",
        supabase_secret_key="sec",
        supabase_jwks_url="https://example.supabase.co/jwks",
        gemini_vision_models=" gemini-3.8-flash , , gemini-3.6-flash ",
        gemini_fast_models="gemini-3.5-flash-lite, gemini-3.1-flash-lite",
    )
    assert cfg.vision_model_chain == ["gemini-3.8-flash", "gemini-3.6-flash"]
    assert cfg.fast_model_chain == ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]


def test_generate_with_fallback_on_503_unavailable():
    calls = []

    def handler(*, model, contents, config=None):
        calls.append(model)
        if model == "gemini-3.8-flash":
            raise errors.APIError(
                503,
                {"error": {"code": 503, "status": "UNAVAILABLE", "message": "Model overloaded"}},
            )
        return SimpleNamespace(text="ok-from-backup")

    fake_client = _make_fake_client(handler)
    response, model_used = generate_with_fallback(
        contents="diagnose leaf",
        models=["gemini-3.8-flash", "gemini-3.6-flash"],
        retry_delay_seconds=0,
        client=fake_client,
    )

    assert model_used == "gemini-3.6-flash"
    assert response.text == "ok-from-backup"
    assert calls == ["gemini-3.8-flash", "gemini-3.8-flash", "gemini-3.6-flash"]


def test_generate_with_fallback_on_429_and_404():
    calls = []

    def handler(*, model, contents, config=None):
        calls.append(model)
        if model == "m-404":
            raise errors.APIError(
                404,
                {"error": {"code": 404, "status": "NOT_FOUND", "message": "Not found"}},
            )
        if model == "m-429":
            raise errors.APIError(
                429,
                {"error": {"code": 429, "status": "RESOURCE_EXHAUSTED", "message": "Quota exceeded"}},
            )
        return SimpleNamespace(text="ok")

    fake_client = _make_fake_client(handler)
    response, model_used = generate_with_fallback(
        contents="query",
        models=["m-404", "m-429", "m-ok"],
        retry_delay_seconds=0,
        client=fake_client,
    )

    assert model_used == "m-ok"
    assert response.text == "ok"
    # 404 skips immediately after 1 attempt; 429 retries up to 2 attempts before failing over
    assert calls == ["m-404", "m-429", "m-429", "m-ok"]


def test_generate_with_fallback_fails_fast_on_401():
    calls = []

    def handler(*, model, contents, config=None):
        calls.append(model)
        raise errors.APIError(
            401,
            {"error": {"code": 401, "status": "UNAUTHENTICATED", "message": "Invalid API key"}},
        )

    fake_client = _make_fake_client(handler)
    with pytest.raises(errors.APIError):
        generate_with_fallback(
            contents="query",
            models=["gemini-3.8-flash", "gemini-3.6-flash"],
            retry_delay_seconds=0,
            client=fake_client,
        )

    assert calls == ["gemini-3.8-flash"]


def test_pre_llm_greeting_fast_path_and_non_false_positive():
    assert _match_fast_greeting_or_thanks("hello", "en") is not None
    assert _match_fast_greeting_or_thanks("नमस्ते", "hi") is not None
    assert _match_fast_greeting_or_thanks("धन्यवाद", "hi") is not None
    assert _match_fast_greeting_or_thanks("thanks", "en") is not None
    # 'chilli' contains 'hi' as a substring — must NOT trigger greeting fast-path
    assert _match_fast_greeting_or_thanks("whitefly in chilli", "en") is None

    with patch("app.voice_module.plant_advisor._get_gemini", side_effect=AssertionError("LLM must not be called")):
        reply = get_plant_diagnosis("hello", language="en")
        assert "Plant Scientist" in reply

        structured = asyncio.run(get_structured_plant_advisory(query="धन्यवाद", language="hi"))
        assert structured.intent == "greeting"
        assert structured.confidence >= 0.90
        assert structured.is_followup is False


def test_modality_aware_model_selection():
    observed_chains = []

    async def fake_agenerate(*, contents, models=None, **kwargs):
        observed_chains.append(list(models))
        resp = SimpleNamespace(
            text='{"intent": "diagnosis", "confidence": 0.9, "reply_text": "Apply neem oil 5ml/L.", "is_followup": false, "follow_up_question": null}',
            usage_metadata=None,
        )
        return resp, models[0]

    with (
        patch("app.voice_module.plant_advisor._get_gemini", return_value=object()),
        patch("app.voice_module.plant_advisor.agenerate_with_fallback", side_effect=fake_agenerate),
    ):
        asyncio.run(
            get_structured_plant_advisory(
                query="tomato yellow leaves",
                language="en",
                images_bytes=None,
            )
        )
        asyncio.run(
            get_structured_plant_advisory(
                query="analyze leaf",
                language="en",
                images_bytes=[b"\xff\xd8\xff\xd9"],
            )
        )

    assert observed_chains[0][0] == "gemini-3.5-flash-lite"
    assert observed_chains[1][0] == "gemini-3.8-flash"


def test_resolve_crop_memory_uses_valid_schema_columns():
    from app.api.v1.voice import resolve_crop_memory

    selected_queries = []

    class FakeTable:
        def __init__(self, table_name):
            self.table_name = table_name
            self.filters = []
            self.select_cols = ""

        def select(self, cols):
            self.select_cols = cols
            selected_queries.append((self.table_name, cols))
            return self

        def eq(self, col, val):
            self.filters.append((col, val))
            return self

        def is_(self, col, val):
            self.filters.append((col, val))
            return self

        def order(self, *args, **kwargs):
            return self

        def limit(self, *args, **kwargs):
            return self

        def execute(self):
            selected_queries.append(("filters", self.table_name, list(self.filters)))
            if self.table_name == "farm_crops":
                return SimpleNamespace(
                    data=[
                        {
                            "id": "fc-1",
                            "crop_type_id": "crop-tomato",
                            "custom_name": None,
                            "planted_date": "2026-10-01",
                            "crops": {"name": "Tomato", "hindi_name": "टमाटर"},
                        }
                    ]
                )
            if self.table_name == "diagnoses":
                return SimpleNamespace(
                    data=[{"disease_name": "Early Blight", "severity": "Moderate", "resolved_at": None}]
                )
            if self.table_name == "farm_crop_tasks":
                return SimpleNamespace(data=[{"title": "Neem spray"}])
            return SimpleNamespace(data=[])

    fake_sb = SimpleNamespace(table=lambda name: FakeTable(name))
    with patch("app.api.v1.voice.supabase", fake_sb):
        crop_name, summary, active_issue = asyncio.run(
            resolve_crop_memory(user_id="u-1", crop_id="crop-tomato", detected_crop="Tomato")
        )

    assert crop_name == "Tomato"
    assert active_issue == "Early Blight"
    assert "Neem spray" in (summary or "")
    farm_crop_select = next(cols for tbl, cols in selected_queries if tbl == "farm_crops")
    assert "crop_type_id" in farm_crop_select
    assert "crop_id" not in farm_crop_select.replace("crop_type_id", "")
    task_filters = next(f for item in selected_queries if item[0] == "filters" and item[1] == "farm_crop_tasks" for f in [item[2]])
    assert ("completed", False) in task_filters
    assert all(col != "status" for col, _ in task_filters)
