import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from services.settings_service import seed_defaults, get_all_settings


@pytest.mark.asyncio
async def test_seed_defaults_creates_9_settings(session: AsyncSession) -> None:
    await seed_defaults(session)
    settings = await get_all_settings(session)
    assert len(settings) == 11


@pytest.mark.asyncio
async def test_seed_defaults_is_idempotent(session: AsyncSession) -> None:
    await seed_defaults(session)
    await seed_defaults(session)
    settings = await get_all_settings(session)
    assert len(settings) == 11


@pytest.mark.asyncio
async def test_get_settings_endpoint(
    client: AsyncClient, session: AsyncSession
) -> None:
    await seed_defaults(session)
    resp = await client.get("/api/v1/settings")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["settings"]) == 11
    keys = {s["key"] for s in data["settings"]}
    assert "confidence_threshold" in keys
    assert "tts_enabled" in keys


@pytest.mark.asyncio
async def test_update_settings_endpoint(
    client: AsyncClient, session: AsyncSession
) -> None:
    await seed_defaults(session)
    resp = await client.put(
        "/api/v1/settings",
        json={"settings": [{"key": "confidence_threshold", "value": "0.9"}]},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["updated"]) == 1
    assert data["updated"][0]["value"] == "0.9"

    # Verify persistence
    resp2 = await client.get("/api/v1/settings")
    settings = {s["key"]: s["value"] for s in resp2.json()["settings"]}
    assert settings["confidence_threshold"] == "0.9"
