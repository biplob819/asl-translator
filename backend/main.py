import asyncio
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
from api.v1.ws_conversation import router as ws_conversation_router
from api.v1.languages import router as languages_router
from api.v1.translate import router as translate_router
from ml.model_registry import SignLanguageRegistry, SignLanguageConfig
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

    # Set up language registry
    registry = SignLanguageRegistry()
    norm_stats_path = str(settings.WORD_MODEL_PATH).replace("word_lstm.onnx", "word_norm_stats.npz")

    registry.register(SignLanguageConfig(
        code="asl",
        name="American Sign Language",
        alphabet="A-Z (one-handed)",
        fingerspelling_model_path=settings.FINGERSPELLING_MODEL_PATH,
        fingerspelling_label_map_path=settings.FINGERSPELLING_LABEL_MAP_PATH,
        word_model_path=settings.WORD_MODEL_PATH,
        word_label_map_path=settings.WORD_LABEL_MAP_PATH,
        word_norm_stats_path=norm_stats_path,
        available=True,
    ))
    registry.register(SignLanguageConfig(
        code="bsl",
        name="British Sign Language",
        alphabet="A-Z (two-handed)",
        available=False,
    ))
    registry.register(SignLanguageConfig(
        code="isl",
        name="Irish Sign Language",
        alphabet="A-Z (one-handed)",
        available=False,
    ))

    app.state.language_registry = registry
    app.state.language_switch_lock = asyncio.Lock()

    # Load ASL models via registry
    try:
        loaded = registry.load_language("asl")
        app.state.fingerspelling_classifier = loaded.fingerspelling
        app.state.models_loaded = loaded.fingerspelling is not None and loaded.fingerspelling.is_loaded
        app.state.word_classifier = loaded.word
        app.state.word_model_loaded = loaded.word is not None and loaded.word.is_loaded
        logger.info("ASL models loaded via registry")
    except Exception as e:
        logger.exception("Failed to load ASL models")
        app.state.fingerspelling_classifier = None
        app.state.models_loaded = False
        app.state.word_classifier = None
        app.state.word_model_loaded = False

    # Check Alembic migration status
    try:
        from alembic.config import Config
        from alembic.script import ScriptDirectory
        from alembic.runtime.migration import MigrationContext

        alembic_cfg = Config("alembic.ini")
        script = ScriptDirectory.from_config(alembic_cfg)
        head_rev = script.get_current_head()

        from core.database import engine
        async with engine.connect() as conn:
            def _get_current(connection):
                context = MigrationContext.configure(connection)
                return context.get_current_revision()
            current_rev = await conn.run_sync(_get_current)

        if current_rev != head_rev:
            logger.warning(
                "Database migration behind: current=%s, head=%s. Run: alembic upgrade head",
                current_rev, head_rev,
            )
    except Exception as e:
        logger.warning("Could not check migration status: %s", e)

    yield


app = FastAPI(
    title="ASL Translator API",
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(eval_router, prefix="/api/v1", tags=["eval"])
app.include_router(health_router, prefix="/api/v1", tags=["health"])
app.include_router(history_router, prefix="/api/v1", tags=["history"])
app.include_router(settings_router, prefix="/api/v1", tags=["settings"])
app.include_router(ws_fingerspelling_router, tags=["websocket"])
app.include_router(ws_word_router, tags=["websocket"])
app.include_router(ws_conversation_router, tags=["websocket"])
app.include_router(languages_router, prefix="/api/v1", tags=["languages"])
app.include_router(translate_router, prefix="/api/v1", tags=["translate"])
