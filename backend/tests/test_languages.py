"""Tests for the language API endpoints and model registry."""

import pytest
from httpx import ASGITransport, AsyncClient

from main import app
from ml.model_registry import SignLanguageRegistry, SignLanguageConfig
from tests.conftest import _ensure_app_state

_ensure_app_state(app)


class TestLanguageAPI:
    """Language API endpoint tests."""

    @pytest.mark.anyio
    async def test_list_languages(self):
        """List all supported languages."""
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            resp = await client.get("/api/v1/languages")
            assert resp.status_code == 200
            data = resp.json()
            assert "languages" in data
            assert "active" in data
            assert data["active"] == "asl"
            # Should have ASL, BSL, ISL
            codes = [lang["code"] for lang in data["languages"]]
            assert "asl" in codes
            assert "bsl" in codes
            assert "isl" in codes

    @pytest.mark.anyio
    async def test_asl_is_available(self):
        """ASL should be marked as available."""
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            resp = await client.get("/api/v1/languages")
            data = resp.json()
            asl = next(l for l in data["languages"] if l["code"] == "asl")
            assert asl["available"] is True

    @pytest.mark.anyio
    async def test_bsl_not_available(self):
        """BSL should be marked as coming soon."""
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            resp = await client.get("/api/v1/languages")
            data = resp.json()
            bsl = next(l for l in data["languages"] if l["code"] == "bsl")
            assert bsl["available"] is False

    @pytest.mark.anyio
    async def test_switch_to_unavailable_returns_400(self):
        """Switching to BSL (unavailable) should return 400."""
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            resp = await client.post(
                "/api/v1/languages/switch",
                json={"code": "bsl"},
            )
            assert resp.status_code == 400
            assert "not yet available" in resp.json()["detail"]

    @pytest.mark.anyio
    async def test_switch_to_unknown_returns_400(self):
        """Switching to unknown language should return 400."""
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            resp = await client.post(
                "/api/v1/languages/switch",
                json={"code": "xyz"},
            )
            assert resp.status_code == 400

    @pytest.mark.anyio
    async def test_switch_to_asl_succeeds(self):
        """Switching to ASL (already active, available) should succeed."""
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            resp = await client.post(
                "/api/v1/languages/switch",
                json={"code": "asl"},
            )
            assert resp.status_code == 200
            data = resp.json()
            assert data["code"] == "asl"
            assert data["fingerspelling_loaded"] is True


class TestModelRegistry:
    """Unit tests for SignLanguageRegistry."""

    def test_register_and_list(self):
        """Register languages and list them."""
        registry = SignLanguageRegistry()
        registry.register(SignLanguageConfig(
            code="test",
            name="Test Sign Language",
            alphabet="A-Z",
            available=True,
        ))
        langs = registry.supported_languages
        assert len(langs) == 1
        assert langs[0]["code"] == "test"

    def test_switch_to_unavailable_raises(self):
        """Switching to unavailable language raises ValueError."""
        registry = SignLanguageRegistry()
        registry.register(SignLanguageConfig(
            code="test",
            name="Test",
            alphabet="A-Z",
            available=False,
        ))
        with pytest.raises(ValueError, match="not yet available"):
            registry.switch_language("test")

    def test_switch_to_unknown_raises(self):
        """Switching to unknown language raises ValueError."""
        registry = SignLanguageRegistry()
        with pytest.raises(ValueError, match="Unknown sign language"):
            registry.switch_language("xyz")

    def test_active_code_default(self):
        """Default active code is ASL."""
        registry = SignLanguageRegistry()
        assert registry.active_code == "asl"
