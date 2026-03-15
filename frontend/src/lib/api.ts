/**
 * HTTP client for the ASL Translator backend REST API.
 *
 * Covers /api/v1/settings and /api/v1/history endpoints.
 */

import type {
  AppSettings,
  HistoryCreate,
  HistoryEntry,
  HistoryListResponse,
  LanguageListResponse,
  SettingsResponse,
  SettingsUpdateResponse,
  SwitchLanguageResponse,
  TranslateResponse,
} from "@/types/api";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

// ── Settings ────────────────────────────────────────────────────────

/** Convert raw string-valued settings from the backend into typed AppSettings. */
export function parseSettings(raw: SettingsResponse): AppSettings {
  const map = new Map<string, string>();
  for (const s of raw.settings) {
    map.set(s.key, s.value);
  }

  return {
    confidenceThreshold: parseFloat(map.get("confidence_threshold") ?? "0.85"),
    holdFrames: parseInt(map.get("hold_frames") ?? "15", 10),
    ttsEnabled: (map.get("tts_enabled") ?? "true") === "true",
    ttsVoice: map.get("tts_voice") ?? "",
    ttsRate: parseFloat(map.get("tts_rate") ?? "1.0"),
    sendFps: parseInt(map.get("send_fps") ?? "10", 10),
    showLandmarks: (map.get("show_landmarks") ?? "true") === "true",
    showConfidence: (map.get("show_confidence") ?? "true") === "true",
    wordFrameBuffer: parseInt(map.get("word_frame_buffer") ?? "30", 10),
    signLanguage: map.get("sign_language") ?? "asl",
    ttsLanguage: map.get("tts_language") ?? "en",
  };
}

/** Fetch all settings from the backend and return typed AppSettings. */
export async function fetchSettings(): Promise<AppSettings> {
  const res = await fetch(`${API_BASE}/settings`);
  if (!res.ok) {
    throw new Error(`Failed to fetch settings: ${res.status}`);
  }
  const data: SettingsResponse = await res.json();
  return parseSettings(data);
}

/** Send setting updates to the backend. */
export async function updateSettings(
  updates: { key: string; value: string }[],
): Promise<void> {
  const res = await fetch(`${API_BASE}/settings`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ settings: updates }),
  });
  if (!res.ok) {
    throw new Error(`Failed to update settings: ${res.status}`);
  }
  // Consume the response body but we don't need it
  await res.json() as SettingsUpdateResponse;
}

// ── History ─────────────────────────────────────────────────────────

/** Fetch all history entries. */
export async function fetchHistory(): Promise<HistoryEntry[]> {
  const res = await fetch(`${API_BASE}/history`);
  if (!res.ok) {
    throw new Error(`Failed to fetch history: ${res.status}`);
  }
  const data: HistoryListResponse = await res.json();
  return data.history;
}

/** Save a new history entry and return it. */
export async function saveHistory(
  entry: HistoryCreate,
): Promise<HistoryEntry> {
  const res = await fetch(`${API_BASE}/history`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entry),
  });
  if (!res.ok) {
    throw new Error(`Failed to save history: ${res.status}`);
  }
  return res.json() as Promise<HistoryEntry>;
}

/** Delete a single history entry by ID. */
export async function deleteHistoryEntry(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/history/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error(`Failed to delete history entry: ${res.status}`);
  }
}

/** Delete all history entries. */
export async function clearHistory(): Promise<void> {
  const res = await fetch(`${API_BASE}/history`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error(`Failed to clear history: ${res.status}`);
  }
}

// ── Languages ────────────────────────────────────────────────────────

/** Fetch supported sign languages. */
export async function fetchLanguages(): Promise<LanguageListResponse> {
  const res = await fetch(`${API_BASE}/languages`);
  if (!res.ok) {
    throw new Error(`Failed to fetch languages: ${res.status}`);
  }
  return res.json() as Promise<LanguageListResponse>;
}

/** Switch active sign language. */
export async function switchLanguage(code: string): Promise<SwitchLanguageResponse> {
  const res = await fetch(`${API_BASE}/languages/switch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  if (!res.ok) {
    throw new Error(`Failed to switch language: ${res.status}`);
  }
  return res.json() as Promise<SwitchLanguageResponse>;
}

// ── Translation ────────────────────────────────────────────────────────

/** Translate text to a target language. */
export async function translateText(text: string, targetLang: string): Promise<TranslateResponse> {
  const res = await fetch(`${API_BASE}/translate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, target_lang: targetLang }),
  });
  if (!res.ok) {
    throw new Error(`Failed to translate: ${res.status}`);
  }
  return res.json() as Promise<TranslateResponse>;
}
