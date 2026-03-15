import uuid
from datetime import datetime, timezone

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models_db.tables import RecognitionHistory


async def create_history_entry(
    session: AsyncSession,
    text: str,
    mode: str,
    confidence_avg: float,
    signs_count: int,
) -> RecognitionHistory:
    entry = RecognitionHistory(
        id=str(uuid.uuid4()),
        text=text,
        mode=mode,
        confidence_avg=confidence_avg,
        signs_count=signs_count,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    session.add(entry)
    await session.commit()
    return entry


async def get_all_history(
    session: AsyncSession, limit: int = 50, offset: int = 0
) -> list[RecognitionHistory]:
    result = await session.execute(
        select(RecognitionHistory)
        .order_by(RecognitionHistory.created_at.desc())
        .offset(offset)
        .limit(limit)
    )
    return list(result.scalars().all())


async def delete_history_entry(session: AsyncSession, entry_id: str) -> bool:
    result = await session.execute(
        select(RecognitionHistory).where(RecognitionHistory.id == entry_id)
    )
    entry = result.scalar_one_or_none()
    if entry is None:
        return False
    await session.delete(entry)
    await session.commit()
    return True


async def clear_all_history(session: AsyncSession) -> int:
    result = await session.execute(
        select(func.count()).select_from(RecognitionHistory)
    )
    count = result.scalar() or 0
    await session.execute(delete(RecognitionHistory))
    await session.commit()
    return count
