from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from api.v1.schemas import (
    SettingOut,
    SettingsResponse,
    SettingsUpdateRequest,
    SettingsUpdateResponse,
)
from core.database import get_session
from services.settings_service import get_all_settings, update_settings

router = APIRouter()


@router.get("/settings", response_model=SettingsResponse)
async def get_settings(
    session: AsyncSession = Depends(get_session),
) -> SettingsResponse:
    settings = await get_all_settings(session)
    return SettingsResponse(
        settings=[SettingOut.model_validate(s) for s in settings]
    )


@router.put("/settings", response_model=SettingsUpdateResponse)
async def put_settings(
    body: SettingsUpdateRequest,
    session: AsyncSession = Depends(get_session),
) -> SettingsUpdateResponse:
    updates = [{"key": u.key, "value": u.value} for u in body.settings]
    updated = await update_settings(session, updates)
    return SettingsUpdateResponse(
        updated=[SettingOut.model_validate(s) for s in updated]
    )
