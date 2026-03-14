from enum import StrEnum


class RecognitionMode(StrEnum):
    FINGERSPELLING = "fingerspelling"
    WORD = "word"


class HealthStatus(StrEnum):
    OK = "ok"
    DEGRADED = "degraded"
    ERROR = "error"


class SettingKey(StrEnum):
    CONFIDENCE_THRESHOLD = "confidence_threshold"
    HOLD_FRAMES = "hold_frames"
    TTS_ENABLED = "tts_enabled"
    TTS_VOICE = "tts_voice"
    TTS_RATE = "tts_rate"
    SEND_FPS = "send_fps"
    SHOW_LANDMARKS = "show_landmarks"
    SHOW_CONFIDENCE = "show_confidence"
    WORD_FRAME_BUFFER = "word_frame_buffer"


DEFAULT_SETTINGS: dict[str, str] = {
    SettingKey.CONFIDENCE_THRESHOLD: "0.85",
    SettingKey.HOLD_FRAMES: "15",
    SettingKey.TTS_ENABLED: "true",
    SettingKey.TTS_VOICE: "",
    SettingKey.TTS_RATE: "1.0",
    SettingKey.SEND_FPS: "10",
    SettingKey.SHOW_LANDMARKS: "true",
    SettingKey.SHOW_CONFIDENCE: "true",
    SettingKey.WORD_FRAME_BUFFER: "30",
}
