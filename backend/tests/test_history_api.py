import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession


@pytest.mark.asyncio
async def test_get_history_empty(client: AsyncClient) -> None:
    resp = await client.get("/api/v1/history")
    assert resp.status_code == 200
    data = resp.json()
    assert data["history"] == []


@pytest.mark.asyncio
async def test_create_history_entry(client: AsyncClient) -> None:
    resp = await client.post(
        "/api/v1/history",
        json={
            "text": "hello",
            "mode": "fingerspelling",
            "confidence_avg": 0.95,
            "signs_count": 5,
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["text"] == "hello"
    assert data["mode"] == "fingerspelling"
    assert data["confidence_avg"] == 0.95
    assert data["signs_count"] == 5
    assert "id" in data
    assert "created_at" in data

    # Verify it appears in GET
    resp2 = await client.get("/api/v1/history")
    assert len(resp2.json()["history"]) == 1


@pytest.mark.asyncio
async def test_delete_history_entry(client: AsyncClient) -> None:
    resp = await client.post(
        "/api/v1/history",
        json={
            "text": "delete-me",
            "mode": "word",
            "confidence_avg": 0.8,
            "signs_count": 3,
        },
    )
    entry_id = resp.json()["id"]

    resp2 = await client.delete(f"/api/v1/history/{entry_id}")
    assert resp2.status_code == 200
    assert resp2.json()["deleted"] is True


@pytest.mark.asyncio
async def test_delete_nonexistent_returns_404(client: AsyncClient) -> None:
    resp = await client.delete("/api/v1/history/nonexistent-id")
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_clear_all_history(client: AsyncClient) -> None:
    # Create two entries
    for text in ["a", "b"]:
        await client.post(
            "/api/v1/history",
            json={
                "text": text,
                "mode": "fingerspelling",
                "confidence_avg": 0.5,
                "signs_count": 1,
            },
        )

    resp = await client.delete("/api/v1/history")
    assert resp.status_code == 200
    assert resp.json()["cleared"] >= 2

    # Verify empty
    resp2 = await client.get("/api/v1/history")
    assert resp2.json()["history"] == []
