from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from core.constants import DEFAULT_SETTINGS
from models_db.tables import Setting


async def get_all_settings(session: AsyncSession) -> list[Setting]:
    result = await session.execute(select(Setting).order_by(Setting.key))
    return list(result.scalars().all())


async def update_settings(
    session: AsyncSession, updates: list[dict[str, str]]
) -> list[Setting]:
    updated: list[Setting] = []
    for item in updates:
        result = await session.execute(
            select(Setting).where(Setting.key == item["key"])
        )
        setting = result.scalar_one_or_none()
        if setting:
            setting.value = item["value"]
            setting.updated_at = datetime.now(timezone.utc).isoformat()
            updated.append(setting)
    await session.commit()
    return updated


async def seed_defaults(session: AsyncSession) -> None:
    result = await session.execute(select(Setting))
    existing_keys = {s.key for s in result.scalars().all()}

    for key, value in DEFAULT_SETTINGS.items():
        if key not in existing_keys:
            session.add(Setting(key=key, value=value))

    await session.commit()
