from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    DATABASE_URL: str = "sqlite+aiosqlite:///./asl.db"
    ALLOWED_ORIGINS: str = "http://localhost:3000"
    APP_VERSION: str = "1.0.0"

    FINGERSPELLING_MODEL_PATH: str = "models/fingerspelling_rf.joblib"
    WORD_MODEL_PATH: str = "models/word_lstm.tflite"
    FINGERSPELLING_LABEL_MAP_PATH: str = "ml/label_maps/fingerspelling_label_map.json"
    WORD_LABEL_MAP_PATH: str = "ml/label_maps/word_label_map.json"

    @property
    def allowed_origins_list(self) -> list[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",")]


settings = Settings()
