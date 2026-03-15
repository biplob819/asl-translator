import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_returns_ok(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert isinstance(data["models_loaded"], bool)
    assert data["version"] == "1.0.0"


@pytest.mark.asyncio
async def test_health_response_shape(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/health")
    data = resp.json()
    assert set(data.keys()) == {"status", "models_loaded", "word_model_loaded", "db_connected", "version"}
