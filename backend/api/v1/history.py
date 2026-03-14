from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from api.v1.schemas import (
    HistoryCreate,
    HistoryDeleteResponse,
    HistoryListResponse,
    HistoryOut,
)
from core.database import get_session
from services.history_service import (
    clear_all_history,
    create_history_entry,
    delete_history_entry,
    get_all_history,
)

router = APIRouter()


@router.get("/history", response_model=HistoryListResponse)
async def get_history(
    session: AsyncSession = Depends(get_session),
) -> HistoryListResponse:
    entries = await get_all_history(session)
    return HistoryListResponse(
        history=[HistoryOut.model_validate(e) for e in entries]
    )


@router.post("/history", response_model=HistoryOut, status_code=201)
async def post_history(
    body: HistoryCreate,
    session: AsyncSession = Depends(get_session),
) -> HistoryOut:
    entry = await create_history_entry(
        session,
        text=body.text,
        mode=body.mode,
        confidence_avg=body.confidence_avg,
        signs_count=body.signs_count,
    )
    return HistoryOut.model_validate(entry)


@router.delete("/history/{entry_id}", response_model=HistoryDeleteResponse)
async def delete_history(
    entry_id: str,
    session: AsyncSession = Depends(get_session),
) -> HistoryDeleteResponse:
    deleted = await delete_history_entry(session, entry_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="History entry not found")
    return HistoryDeleteResponse(deleted=True)


@router.delete("/history")
async def clear_history(
    session: AsyncSession = Depends(get_session),
) -> dict[str, int]:
    count = await clear_all_history(session)
    return {"cleared": count}
