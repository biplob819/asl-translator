from contextlib import asynccontextmanager
from collections.abc import AsyncGenerator
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.v1.health import router as health_router
from api.v1.history import router as history_router
from api.v1.settings import router as settings_router
from api.v1.ws_fingerspelling import router as ws_fingerspelling_router
from core.config import settings
from core.database import async_session_factory
from ml.classifier import FingerspellingClassifier
from services.settings_service import seed_defaults

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    # Seed default settings
    async with async_session_factory() as session:
        await seed_defaults(session)

    # Load fingerspelling model
    classifier = FingerspellingClassifier(
        model_path=settings.FINGERSPELLING_MODEL_PATH,
        label_map_path=settings.FINGERSPELLING_LABEL_MAP_PATH,
    )
    try:
        classifier.load()
        logger.info("Fingerspelling model loaded successfully")
        app.state.fingerspelling_classifier = classifier
        app.state.models_loaded = True
    except FileNotFoundError as e:
        logger.warning(f"Fingerspelling model not found: {e}")
        app.state.fingerspelling_classifier = None
        app.state.models_loaded = False

    yield


app = FastAPI(
    title="ASL Translator API",
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api/v1", tags=["health"])
app.include_router(history_router, prefix="/api/v1", tags=["history"])
app.include_router(settings_router, prefix="/api/v1", tags=["settings"])
app.include_router(ws_fingerspelling_router, tags=["websocket"])
