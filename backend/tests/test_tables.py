import pytest
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from models_db.tables import Setting, RecognitionHistory


@pytest.mark.asyncio
async def test_tables_exist(session: AsyncSession) -> None:
    result = await session.execute(
        text("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
    )
    tables = {row[0] for row in result.fetchall()}
    assert "settings" in tables
    assert "recognition_history" in tables


@pytest.mark.asyncio
async def test_setting_insert_and_query(session: AsyncSession) -> None:
    setting = Setting(key="test_key", value="test_value")
    session.add(setting)
    await session.commit()

    result = await session.execute(select(Setting).where(Setting.key == "test_key"))
    fetched = result.scalar_one()
    assert fetched.value == "test_value"
    assert fetched.id is not None
    assert fetched.updated_at is not None


@pytest.mark.asyncio
async def test_recognition_history_insert(session: AsyncSession) -> None:
    entry = RecognitionHistory(
        text="hello",
        mode="fingerspelling",
        confidence_avg=0.95,
        signs_count=5,
    )
    session.add(entry)
    await session.commit()

    result = await session.execute(select(RecognitionHistory))
    fetched = result.scalar_one()
    assert fetched.text == "hello"
    assert fetched.id is not None
    assert fetched.created_at is not None
