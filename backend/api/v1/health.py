from fastapi import APIRouter

from api.v1.schemas import HealthResponse
from core.config import settings

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    return HealthResponse(
        status="ok",
        models_loaded=False,
        version=settings.APP_VERSION,
    )
