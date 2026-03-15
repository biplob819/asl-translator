"""Sign language model registry — supports hot-swapping between ASL, BSL, ISL.

Each language has its own set of models (fingerspelling + word).
Only ASL has trained models; BSL/ISL are registered as "coming soon".
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from pathlib import Path

from ml.classifier import FingerspellingClassifier
from ml.word_classifier import WordClassifier

logger = logging.getLogger(__name__)


@dataclass
class SignLanguageConfig:
    """Configuration for a single sign language."""
    code: str  # "asl", "bsl", "isl"
    name: str  # "American Sign Language"
    alphabet: str  # "A-Z (one-handed)" or "A-Z (two-handed)"
    fingerspelling_model_path: str | None = None
    fingerspelling_label_map_path: str | None = None
    word_model_path: str | None = None
    word_label_map_path: str | None = None
    word_norm_stats_path: str | None = None
    available: bool = False  # False = "coming soon"


@dataclass
class LoadedLanguage:
    """A loaded sign language with its classifiers."""
    config: SignLanguageConfig
    fingerspelling: FingerspellingClassifier | None = None
    word: WordClassifier | None = None


class SignLanguageRegistry:
    """Registry of supported sign languages with model hot-swap."""

    def __init__(self) -> None:
        self._languages: dict[str, SignLanguageConfig] = {}
        self._loaded: dict[str, LoadedLanguage] = {}
        self._active_code: str = "asl"

    def register(self, config: SignLanguageConfig) -> None:
        """Register a sign language configuration."""
        self._languages[config.code] = config

    @property
    def active_code(self) -> str:
        return self._active_code

    @property
    def active(self) -> LoadedLanguage | None:
        return self._loaded.get(self._active_code)

    @property
    def supported_languages(self) -> list[dict]:
        """Return list of supported languages with availability status."""
        return [
            {
                "code": cfg.code,
                "name": cfg.name,
                "alphabet": cfg.alphabet,
                "available": cfg.available,
            }
            for cfg in self._languages.values()
        ]

    def load_language(self, code: str) -> LoadedLanguage:
        """Load models for a specific language. Returns cached if already loaded."""
        if code in self._loaded:
            return self._loaded[code]

        config = self._languages.get(code)
        if not config:
            raise ValueError(f"Unknown sign language: {code}")

        if not config.available:
            raise ValueError(f"{config.name} is not yet available (coming soon)")

        loaded = LoadedLanguage(config=config)

        # Load fingerspelling model
        if config.fingerspelling_model_path and config.fingerspelling_label_map_path:
            try:
                clf = FingerspellingClassifier(
                    model_path=config.fingerspelling_model_path,
                    label_map_path=config.fingerspelling_label_map_path,
                )
                clf.load()
                loaded.fingerspelling = clf
                logger.info(f"Loaded {code} fingerspelling model")
            except FileNotFoundError as e:
                logger.warning(f"Failed to load {code} fingerspelling model: {e}")

        # Load word model
        if config.word_model_path and config.word_label_map_path and config.word_norm_stats_path:
            try:
                word_clf = WordClassifier(
                    model_path=config.word_model_path,
                    label_map_path=config.word_label_map_path,
                    norm_stats_path=config.word_norm_stats_path,
                )
                word_clf.load()
                loaded.word = word_clf
                logger.info(f"Loaded {code} word model")
            except FileNotFoundError as e:
                logger.warning(f"Failed to load {code} word model: {e}")

        self._loaded[code] = loaded
        return loaded

    def switch_language(self, code: str) -> LoadedLanguage:
        """Switch active language. Loads models if not already loaded."""
        loaded = self.load_language(code)
        self._active_code = code
        logger.info(f"Switched active language to {code}")
        return loaded
