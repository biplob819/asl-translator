// Matches backend Pydantic schemas (api/v1/schemas.py)

export interface HealthResponse {
  status: string;
  models_loaded: boolean;
  version: string;
}

export interface SettingOut {
  id: string;
  key: string;
  value: string;
  updated_at: string;
}

export interface SettingsResponse {
  settings: SettingOut[];
}

export interface SettingUpdate {
  key: string;
  value: string;
}

export interface SettingsUpdateRequest {
  settings: SettingUpdate[];
}

export interface SettingsUpdateResponse {
  updated: SettingOut[];
}

export interface PredictionResponse {
  type: "prediction";
  sign: string;
  confidence: number;
  mode: "fingerspelling" | "word";
  inference_ms: number;
}

export interface LandmarkMessage {
  type: "landmarks";
  landmarks: number[];
  handedness: "left" | "right";
  timestamp: string;
}

export interface LandmarkSequenceMessage {
  type: "landmark_sequence";
  frames: number[][];
  frame_count: number;
  timestamp: string;
}

// --- History types ---

export interface HistoryCreate {
  text: string;
  mode: string;
  confidence_avg: number;
  signs_count: number;
}

export interface HistoryEntry {
  id: string;
  text: string;
  mode: string;
  confidence_avg: number;
  signs_count: number;
  created_at: string;
}

export interface HistoryListResponse {
  history: HistoryEntry[];
}

// --- Parsed settings (typed values, not raw strings) ---

export interface AppSettings {
  confidenceThreshold: number;
  holdFrames: number;
  ttsEnabled: boolean;
  ttsVoice: string;
  ttsRate: number;
  sendFps: number;
  showLandmarks: boolean;
  showConfidence: boolean;
  wordFrameBuffer: number;
}
