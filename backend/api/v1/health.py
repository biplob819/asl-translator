from fastapi import APIRouter, Depends, Request
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from api.v1.schemas import HealthResponse
from core.config import settings
from core.database import get_session

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check(
    request: Request,
    session: AsyncSession = Depends(get_session),
) -> HealthResponse:
    models_loaded = getattr(request.app.state, "models_loaded", False)
    word_model_loaded = getattr(request.app.state, "word_model_loaded", False)

    db_connected = True
    try:
        await session.execute(text("SELECT 1"))
    except Exception:
        db_connected = False

    status = "ok" if models_loaded and db_connected else "degraded"

    return HealthResponse(
        status=status,
        models_loaded=models_loaded,
        word_model_loaded=word_model_loaded,
        db_connected=db_connected,
        version=settings.APP_VERSION,
    )
