"""Translation API endpoint."""

from fastapi import APIRouter
from pydantic import BaseModel, Field

from services.translation_service import translate_text

router = APIRouter()

# Supported language codes (matches LANG_CODES in translation_service)
VALID_LANGS = {"en", "es", "hi", "fr", "de"}


class TranslateRequest(BaseModel):
    text: str = Field(..., max_length=500)
    target_lang: str
    source_lang: str = "en"


class TranslateResponse(BaseModel):
    original: str
    translated: str
    source_lang: str
    target_lang: str


@router.post("/translate", response_model=TranslateResponse)
async def translate(body: TranslateRequest) -> TranslateResponse:
    """Translate text from source to target language."""
    translated = await translate_text(
        text=body.text,
        target_lang=body.target_lang,
        source_lang=body.source_lang,
    )
    return TranslateResponse(
        original=body.text,
        translated=translated,
        source_lang=body.source_lang,
        target_lang=body.target_lang,
    )
