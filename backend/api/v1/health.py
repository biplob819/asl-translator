from fastapi import APIRouter, Request

from api.v1.schemas import HealthResponse
from core.config import settings

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check(request: Request) -> HealthResponse:
    models_loaded = getattr(request.app.state, "models_loaded", False)
    word_model_loaded = getattr(request.app.state, "word_model_loaded", False)
    return HealthResponse(
        status="ok",
        models_loaded=models_loaded,
        word_model_loaded=word_model_loaded,
        version=settings.APP_VERSION,
    )
