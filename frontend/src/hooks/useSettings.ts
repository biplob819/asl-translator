"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AppSettings } from "@/types/api";
import { fetchSettings, updateSettings } from "@/lib/api";

/** Default settings matching backend/core/constants.py DEFAULT_SETTINGS. */
const DEFAULT_SETTINGS: AppSettings = {
  confidenceThreshold: 0.85,
  holdFrames: 15,
  ttsEnabled: true,
  ttsVoice: "",
  ttsRate: 1.0,
  sendFps: 10,
  showLandmarks: true,
  showConfidence: true,
  wordFrameBuffer: 30,
  signLanguage: "asl",
  ttsLanguage: "en",
};

/** Maps camelCase AppSettings keys to snake_case backend keys. */
const KEY_MAP: Record<keyof AppSettings, string> = {
  confidenceThreshold: "confidence_threshold",
  holdFrames: "hold_frames",
  ttsEnabled: "tts_enabled",
  ttsVoice: "tts_voice",
  ttsRate: "tts_rate",
  sendFps: "send_fps",
  showLandmarks: "show_landmarks",
  showConfidence: "show_confidence",
  wordFrameBuffer: "word_frame_buffer",
  signLanguage: "sign_language",
  ttsLanguage: "tts_language",
};

interface UseSettingsReturn {
  settings: AppSettings;
  isLoading: boolean;
  error: string | null;
  updateSetting: <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K],
  ) => void;
  resetToDefaults: () => void;
}

export function useSettings(): UseSettingsReturn {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch settings on mount
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const fetched = await fetchSettings();
        if (!cancelled) {
          setSettings(fetched);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load settings",
          );
          // Keep DEFAULT_SETTINGS as fallback
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Optimistic update: apply locally, debounce backend sync. Revert on failure. */
  const updateSetting = useCallback(
    <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      const previous = settings;

      // Optimistic local update (immediate)
      setSettings((prev) => ({ ...prev, [key]: value }));

      // Debounce backend sync
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        const snakeKey = KEY_MAP[key];
        const stringValue = String(value);

        updateSettings([{ key: snakeKey, value: stringValue }]).catch((err) => {
          setSettings(previous);
          setError(
            err instanceof Error ? err.message : "Failed to update setting",
          );
        });
      }, 500);
    },
    [settings],
  );

  /** Reset all settings to defaults (locally and on backend). */
  const resetToDefaults = useCallback(() => {
    const previous = settings;
    setSettings(DEFAULT_SETTINGS);

    const updates = Object.entries(KEY_MAP).map(([camelKey, snakeKey]) => ({
      key: snakeKey,
      value: String(DEFAULT_SETTINGS[camelKey as keyof AppSettings]),
    }));

    updateSettings(updates).catch((err) => {
      setSettings(previous);
      setError(
        err instanceof Error ? err.message : "Failed to reset settings",
      );
    });
  }, [settings]);

  return { settings, isLoading, error, updateSetting, resetToDefaults };
}
