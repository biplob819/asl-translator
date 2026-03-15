"""Translation service using MyMemory API (free, no API key needed).

Rate limit: 5000 chars/day (sufficient for MVP).
"""

import logging
from urllib.parse import quote

import httpx

logger = logging.getLogger(__name__)

MYMEMORY_URL = "https://api.mymemory.translated.net/get"

# Maps our language codes to MyMemory language pairs
LANG_CODES = {
    "en": "en",
    "es": "es",
    "hi": "hi",
    "fr": "fr",
    "de": "de",
}


async def translate_text(text: str, target_lang: str, source_lang: str = "en") -> str:
    """Translate text from source to target language.

    Returns original text if translation fails or target == source.
    """
    if not text.strip():
        return text

    if target_lang == source_lang:
        return text

    src = LANG_CODES.get(source_lang, "en")
    tgt = LANG_CODES.get(target_lang)
    if not tgt:
        logger.warning(f"Unsupported target language: {target_lang}")
        return text

    langpair = f"{src}|{tgt}"

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(
                MYMEMORY_URL,
                params={"q": text, "langpair": langpair},
            )
            response.raise_for_status()
            data = response.json()

            translated = data.get("responseData", {}).get("translatedText", "")
            if translated and translated.lower() != text.lower():
                return translated

            return text

    except Exception as e:
        logger.warning(f"Translation failed ({source_lang} → {target_lang}): {e}")
        return text
