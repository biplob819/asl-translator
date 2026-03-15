import asyncio
from collections.abc import AsyncGenerator

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from core.database import Base, get_session
from models_db.tables import Setting, RecognitionHistory  # noqa: F401


def pytest_addoption(parser):
    parser.addoption(
        "--accuracy-threshold",
        type=float,
        default=0.0,
        help="Fail eval tests if model accuracy is below this threshold",
    )


@pytest.fixture(scope="session")
def accuracy_threshold(request):
    return request.config.getoption("--accuracy-threshold")


@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture
async def session() -> AsyncGenerator[AsyncSession, None]:
    engine = create_async_engine("sqlite+aiosqlite://", echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    factory = async_sessionmaker(engine, expire_on_commit=False)
    async with factory() as session:
        yield session

    await engine.dispose()


@pytest_asyncio.fixture
async def client(session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    from main import app

    async def override_get_session():
        yield session

    app.dependency_overrides[get_session] = override_get_session

    # Ensure app.state has required attributes for WebSocket/language tests
    _ensure_app_state(app)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c

    app.dependency_overrides.clear()


def _ensure_app_state(app) -> None:  # type: ignore
    """Set up app.state attributes needed by endpoints if not already set."""
    from pathlib import Path
    from core.config import settings as app_settings

    if not hasattr(app.state, "fingerspelling_classifier"):
        try:
            from ml.classifier import FingerspellingClassifier
            clf = FingerspellingClassifier(
                model_path=app_settings.FINGERSPELLING_MODEL_PATH,
                label_map_path=app_settings.FINGERSPELLING_LABEL_MAP_PATH,
            )
            clf.load()
            app.state.fingerspelling_classifier = clf
            app.state.models_loaded = True
        except Exception as e:
            import warnings
            warnings.warn(f"Test setup: fingerspelling classifier not loaded: {e}")
            app.state.fingerspelling_classifier = None
            app.state.models_loaded = False

    if not hasattr(app.state, "word_classifier"):
        try:
            from ml.word_classifier import WordClassifier
            norm_stats_path = str(app_settings.WORD_MODEL_PATH).replace("word_lstm.onnx", "word_norm_stats.npz")
            word_clf = WordClassifier(
                model_path=app_settings.WORD_MODEL_PATH,
                label_map_path=app_settings.WORD_LABEL_MAP_PATH,
                norm_stats_path=norm_stats_path,
            )
            word_clf.load()
            app.state.word_classifier = word_clf
            app.state.word_model_loaded = True
        except Exception as e:
            import warnings
            warnings.warn(f"Test setup: word classifier not loaded: {e}")
            app.state.word_classifier = None
            app.state.word_model_loaded = False

    if not hasattr(app.state, "language_registry"):
        from ml.model_registry import SignLanguageRegistry, SignLanguageConfig
        registry = SignLanguageRegistry()
        norm_stats_path = str(app_settings.WORD_MODEL_PATH).replace("word_lstm.onnx", "word_norm_stats.npz")
        registry.register(SignLanguageConfig(
            code="asl", name="American Sign Language", alphabet="A-Z (one-handed)",
            fingerspelling_model_path=app_settings.FINGERSPELLING_MODEL_PATH,
            fingerspelling_label_map_path=app_settings.FINGERSPELLING_LABEL_MAP_PATH,
            word_model_path=app_settings.WORD_MODEL_PATH,
            word_label_map_path=app_settings.WORD_LABEL_MAP_PATH,
            word_norm_stats_path=norm_stats_path,
            available=True,
        ))
        registry.register(SignLanguageConfig(code="bsl", name="British Sign Language", alphabet="A-Z (two-handed)", available=False))
        registry.register(SignLanguageConfig(code="isl", name="Irish Sign Language", alphabet="A-Z (one-handed)", available=False))
        try:
            registry.load_language("asl")
        except Exception as e:
            import warnings
            warnings.warn(f"Test setup: language registry load failed: {e}")
        app.state.language_registry = registry
