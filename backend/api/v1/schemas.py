from pydantic import BaseModel, ConfigDict


class HealthResponse(BaseModel):
    status: str
    models_loaded: bool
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
