import { describe, it, expect } from "vitest";
import { parseSettings } from "@/lib/api";
import type { SettingsResponse } from "@/types/api";

describe("parseSettings", () => {
  const mockResponse: SettingsResponse = {
    settings: [
      { id: "1", key: "confidence_threshold", value: "0.90", updated_at: "2026-01-01" },
      { id: "2", key: "hold_frames", value: "20", updated_at: "2026-01-01" },
      { id: "3", key: "tts_enabled", value: "false", updated_at: "2026-01-01" },
      { id: "4", key: "tts_voice", value: "Alex", updated_at: "2026-01-01" },
      { id: "5", key: "tts_rate", value: "1.5", updated_at: "2026-01-01" },
      { id: "6", key: "send_fps", value: "15", updated_at: "2026-01-01" },
      { id: "7", key: "show_landmarks", value: "false", updated_at: "2026-01-01" },
      { id: "8", key: "show_confidence", value: "true", updated_at: "2026-01-01" },
      { id: "9", key: "word_frame_buffer", value: "45", updated_at: "2026-01-01" },
      { id: "10", key: "sign_language", value: "asl", updated_at: "2026-01-01" },
      { id: "11", key: "tts_language", value: "es", updated_at: "2026-01-01" },
    ],
  };

  it("parses numeric values correctly", () => {
    const result = parseSettings(mockResponse);
    expect(result.confidenceThreshold).toBe(0.9);
    expect(result.holdFrames).toBe(20);
    expect(result.ttsRate).toBe(1.5);
    expect(result.sendFps).toBe(15);
    expect(result.wordFrameBuffer).toBe(45);
  });

  it("parses boolean values correctly", () => {
    const result = parseSettings(mockResponse);
    expect(result.ttsEnabled).toBe(false);
    expect(result.showLandmarks).toBe(false);
    expect(result.showConfidence).toBe(true);
  });

  it("parses string values correctly", () => {
    const result = parseSettings(mockResponse);
    expect(result.ttsVoice).toBe("Alex");
    expect(result.signLanguage).toBe("asl");
    expect(result.ttsLanguage).toBe("es");
  });

  it("provides defaults for missing settings", () => {
    const result = parseSettings({ settings: [] });
    expect(result.confidenceThreshold).toBe(0.85);
    expect(result.holdFrames).toBe(15);
    expect(result.ttsEnabled).toBe(true);
    expect(result.signLanguage).toBe("asl");
    expect(result.ttsLanguage).toBe("en");
  });
});
