"""API endpoints for sign language and TTS language management."""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

router = APIRouter()


class LanguageInfo(BaseModel):
    code: str
    name: str
    alphabet: str
    available: bool


class LanguageListResponse(BaseModel):
    languages: list[LanguageInfo]
    active: str


class SwitchLanguageRequest(BaseModel):
    code: str


class SwitchLanguageResponse(BaseModel):
    code: str
    name: str
    fingerspelling_loaded: bool
    word_loaded: bool


@router.get("/languages", response_model=LanguageListResponse)
async def list_languages(request: Request) -> LanguageListResponse:
    """List all supported sign languages and their availability."""
    registry = getattr(request.app.state, "language_registry", None)
    if not registry:
        return LanguageListResponse(
            languages=[
                LanguageInfo(code="asl", name="American Sign Language", alphabet="A-Z (one-handed)", available=True),
            ],
            active="asl",
        )

    return LanguageListResponse(
        languages=[LanguageInfo(**lang) for lang in registry.supported_languages],
        active=registry.active_code,
    )


@router.post("/languages/switch", response_model=SwitchLanguageResponse)
async def switch_language(request: Request, body: SwitchLanguageRequest) -> SwitchLanguageResponse:
    """Switch the active sign language. Hot-swaps models without restart."""
    registry = getattr(request.app.state, "language_registry", None)
    if not registry:
        raise HTTPException(status_code=503, detail="Language registry not initialized")

    lock = getattr(request.app.state, "language_switch_lock", None)

    async def _do_switch():
        try:
            loaded = registry.switch_language(body.code)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Model load error: {str(e)}")

        # Update app state classifiers for WebSocket endpoints
        request.app.state.fingerspelling_classifier = loaded.fingerspelling
        request.app.state.word_classifier = loaded.word
        request.app.state.models_loaded = loaded.fingerspelling is not None and loaded.fingerspelling.is_loaded
        request.app.state.word_model_loaded = loaded.word is not None and loaded.word.is_loaded
        return loaded

    if lock:
        async with lock:
            loaded = await _do_switch()
    else:
        loaded = await _do_switch()

    return SwitchLanguageResponse(
        code=loaded.config.code,
        name=loaded.config.name,
        fingerspelling_loaded=loaded.fingerspelling is not None and loaded.fingerspelling.is_loaded,
        word_loaded=loaded.word is not None and loaded.word.is_loaded,
    )
