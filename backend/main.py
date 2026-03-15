from contextlib import asynccontextmanager
from collections.abc import AsyncGenerator
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.v1.eval import router as eval_router
from api.v1.health import router as health_router
from api.v1.history import router as history_router
from api.v1.settings import router as settings_router
from api.v1.ws_fingerspelling import router as ws_fingerspelling_router
from api.v1.ws_word import router as ws_word_router
from core.config import settings
from core.database import async_session_factory
from ml.classifier import FingerspellingClassifier
from ml.word_classifier import WordClassifier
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

    # Load word model
    norm_stats_path = str(settings.WORD_MODEL_PATH).replace("word_lstm.onnx", "word_norm_stats.npz")
    word_clf = WordClassifier(
        model_path=settings.WORD_MODEL_PATH,
        label_map_path=settings.WORD_LABEL_MAP_PATH,
        norm_stats_path=norm_stats_path,
    )
    try:
        word_clf.load()
        logger.info("Word model loaded successfully")
        app.state.word_classifier = word_clf
        app.state.word_model_loaded = True
    except FileNotFoundError as e:
        logger.warning(f"Word model not found: {e}")
        app.state.word_classifier = None
        app.state.word_model_loaded = False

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

app.include_router(eval_router, prefix="/api/v1", tags=["eval"])
app.include_router(health_router, prefix="/api/v1", tags=["health"])
app.include_router(history_router, prefix="/api/v1", tags=["history"])
app.include_router(settings_router, prefix="/api/v1", tags=["settings"])
app.include_router(ws_fingerspelling_router, tags=["websocket"])
app.include_router(ws_word_router, tags=["websocket"])
