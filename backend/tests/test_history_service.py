import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from services.history_service import (
    clear_all_history,
    create_history_entry,
    delete_history_entry,
    get_all_history,
)


@pytest.mark.asyncio
async def test_create_history_entry(session: AsyncSession) -> None:
    entry = await create_history_entry(
        session, text="hello", mode="fingerspelling", confidence_avg=0.95, signs_count=5
    )
    assert entry.id is not None
    assert entry.text == "hello"
    assert entry.mode == "fingerspelling"
    assert entry.confidence_avg == 0.95
    assert entry.signs_count == 5
    assert entry.created_at is not None


@pytest.mark.asyncio
async def test_get_all_history_newest_first(session: AsyncSession) -> None:
    await create_history_entry(
        session, text="first", mode="fingerspelling", confidence_avg=0.8, signs_count=1
    )
    await create_history_entry(
        session, text="second", mode="word", confidence_avg=0.9, signs_count=2
    )
    entries = await get_all_history(session)
    assert len(entries) >= 2
    assert entries[0].text == "second"
    assert entries[1].text == "first"


@pytest.mark.asyncio
async def test_get_all_history_default_limit(session: AsyncSession) -> None:
    for i in range(55):
        await create_history_entry(
            session, text=f"entry-{i}", mode="fingerspelling", confidence_avg=0.5, signs_count=1
        )
    entries = await get_all_history(session)
    assert len(entries) == 50  # Default limit is now 50


@pytest.mark.asyncio
async def test_delete_history_entry(session: AsyncSession) -> None:
    entry = await create_history_entry(
        session, text="delete-me", mode="fingerspelling", confidence_avg=0.7, signs_count=3
    )
    result = await delete_history_entry(session, entry.id)
    assert result is True
    # Verify it's gone
    entries = await get_all_history(session)
    ids = [e.id for e in entries]
    assert entry.id not in ids


@pytest.mark.asyncio
async def test_delete_nonexistent_entry(session: AsyncSession) -> None:
    result = await delete_history_entry(session, "nonexistent-id")
    assert result is False


@pytest.mark.asyncio
async def test_clear_all_history(session: AsyncSession) -> None:
    await create_history_entry(
        session, text="a", mode="fingerspelling", confidence_avg=0.5, signs_count=1
    )
    await create_history_entry(
        session, text="b", mode="word", confidence_avg=0.6, signs_count=2
    )
    count = await clear_all_history(session)
    assert count >= 2
    entries = await get_all_history(session)
    assert len(entries) == 0
