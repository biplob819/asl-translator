"""Tests for the translation API endpoint and service."""

import pytest
from httpx import ASGITransport, AsyncClient

from main import app
from tests.conftest import _ensure_app_state
from services.translation_service import translate_text

_ensure_app_state(app)


class TestTranslateAPI:
    """Translation API endpoint tests."""

    @pytest.mark.anyio
    async def test_translate_same_language_returns_original(self):
        """Translating to same language returns original text."""
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            resp = await client.post(
                "/api/v1/translate",
                json={"text": "hello", "target_lang": "en", "source_lang": "en"},
            )
            assert resp.status_code == 200
            data = resp.json()
            assert data["original"] == "hello"
            assert data["translated"] == "hello"

    @pytest.mark.anyio
    async def test_translate_empty_text(self):
        """Translating empty text returns empty."""
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            resp = await client.post(
                "/api/v1/translate",
                json={"text": "", "target_lang": "es"},
            )
            assert resp.status_code == 200
            data = resp.json()
            assert data["translated"] == ""

    @pytest.mark.anyio
    async def test_translate_returns_required_fields(self):
        """Translation response includes all required fields."""
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            resp = await client.post(
                "/api/v1/translate",
                json={"text": "hello", "target_lang": "es"},
            )
            assert resp.status_code == 200
            data = resp.json()
            assert "original" in data
            assert "translated" in data
            assert "source_lang" in data
            assert "target_lang" in data

    @pytest.mark.anyio
    async def test_translate_unsupported_lang_returns_original(self):
        """Unsupported target language returns original text."""
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            resp = await client.post(
                "/api/v1/translate",
                json={"text": "hello", "target_lang": "xx"},
            )
            assert resp.status_code == 200
            data = resp.json()
            # Should fallback to original
            assert data["translated"] == "hello"


class TestTranslationService:
    """Unit tests for translation service."""

    @pytest.mark.anyio
    async def test_same_lang_returns_original(self):
        """Same source and target returns original."""
        result = await translate_text("hello", "en", "en")
        assert result == "hello"

    @pytest.mark.anyio
    async def test_empty_text_returns_empty(self):
        """Empty text returns empty."""
        result = await translate_text("", "es")
        assert result == ""

    @pytest.mark.anyio
    async def test_unsupported_lang_returns_original(self):
        """Unsupported target language returns original."""
        result = await translate_text("hello", "xx")
        assert result == "hello"
