from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class HealthResponse(BaseModel):
    status: str
    models_loaded: bool
    word_model_loaded: bool = False
    db_connected: bool = True
    version: str


class SettingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    key: str
    value: str
    updated_at: str


class SettingsResponse(BaseModel):
    settings: list[SettingOut]


class SettingUpdate(BaseModel):
    key: Literal[
        "confidence_threshold",
        "hold_frames",
        "tts_enabled",
        "tts_voice",
        "tts_rate",
        "send_fps",
        "show_landmarks",
        "show_confidence",
        "word_frame_buffer",
        "sign_language",
        "tts_language",
    ]
    value: str


class SettingsUpdateRequest(BaseModel):
    settings: list[SettingUpdate]


class SettingsUpdateResponse(BaseModel):
    updated: list[SettingOut]


# --- History schemas ---


class HistoryCreate(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    mode: Literal["fingerspelling", "word", "conversation"]
    confidence_avg: float = Field(..., ge=0.0, le=1.0)
    signs_count: int = Field(..., ge=0)


class HistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    text: str
    mode: str
    confidence_avg: float
    signs_count: int
    created_at: str


class HistoryListResponse(BaseModel):
    history: list[HistoryOut]


class HistoryDeleteResponse(BaseModel):
    deleted: bool
