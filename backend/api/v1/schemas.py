from pydantic import BaseModel, ConfigDict


class HealthResponse(BaseModel):
    status: str
    models_loaded: bool
    word_model_loaded: bool = False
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
    key: str
    value: str


class SettingsUpdateRequest(BaseModel):
    settings: list[SettingUpdate]


class SettingsUpdateResponse(BaseModel):
    updated: list[SettingOut]


# --- History schemas ---


class HistoryCreate(BaseModel):
    text: str
    mode: str
    confidence_avg: float
    signs_count: int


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
