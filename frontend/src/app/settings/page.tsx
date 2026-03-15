"use client";

import { useCallback, useEffect, useState } from "react";
import { useSettings } from "@/hooks/useSettings";
import { resetOnboarding } from "@/components/onboarding/WelcomeOverlay";
import { fetchLanguages, switchLanguage } from "@/lib/api";
import type { LanguageInfo } from "@/types/api";

const TTS_LANGUAGES = [
  { code: "en", name: "English", flag: "EN" },
  { code: "es", name: "Spanish", flag: "ES" },
  { code: "hi", name: "Hindi", flag: "HI" },
  { code: "fr", name: "French", flag: "FR" },
  { code: "de", name: "German", flag: "DE" },
];

export default function SettingsPage() {
  const { settings, isLoading, error, updateSetting, resetToDefaults } =
    useSettings();

  const [languages, setLanguages] = useState<LanguageInfo[]>([]);
  const [activeLanguage, setActiveLanguage] = useState("asl");
  const [switchingLanguage, setSwitchingLanguage] = useState(false);

  useEffect(() => {
    fetchLanguages()
      .then((data) => {
        setLanguages(data.languages);
        setActiveLanguage(data.active);
      })
      .catch(() => {
        // Fallback — ASL only
        setLanguages([{ code: "asl", name: "American Sign Language", alphabet: "A-Z (one-handed)", available: true }]);
      });
  }, []);

  const handleLanguageSwitch = useCallback(async (code: string) => {
    setSwitchingLanguage(true);
    try {
      await switchLanguage(code);
      setActiveLanguage(code);
      updateSetting("signLanguage", code);
    } catch {
      // Stay on current language
    } finally {
      setSwitchingLanguage(false);
    }
  }, [updateSetting]);

  // Convert hold frames to seconds for display (frames / sendFps)
  const holdDuration = settings.holdFrames / settings.sendFps;

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="flex items-center justify-between border-b border-border px-6 py-3">
          <span className="text-sm font-semibold text-text-primary">ASL Translator</span>
          <div className="flex items-center gap-3">
            <div className="h-4 w-14 animate-pulse rounded bg-border" />
            <div className="h-4 w-12 animate-pulse rounded bg-border" />
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 p-6">
          <div>
            <div className="h-7 w-32 animate-pulse rounded bg-border" />
            <div className="mt-2 h-4 w-64 animate-pulse rounded bg-border" />
          </div>
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col gap-4 rounded-lg border border-border p-5">
              <div className="h-3 w-24 animate-pulse rounded bg-border" />
              <div className="flex items-center justify-between">
                <div className="h-4 w-40 animate-pulse rounded bg-border" />
                <div className="h-6 w-11 animate-pulse rounded-full bg-border" />
              </div>
              <div className="h-2 w-full animate-pulse rounded bg-border" />
            </div>
          ))}
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <a href="/" className="text-sm font-semibold text-text-primary">
          ASL Translator
        </a>
        <div className="flex items-center gap-3">
          <a
            href="/practice"
            className="rounded-md px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-accent-subtle hover:text-text-primary"
          >
            Practice
          </a>
          <a
            href="/history"
            className="rounded-md px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-accent-subtle hover:text-text-primary"
          >
            History
          </a>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 p-6">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Settings</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Adjust recognition, speech, and display preferences.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-error bg-error-subtle px-4 py-3 text-sm text-error">
            {error}
          </div>
        )}

        {/* Recognition */}
        <section className="flex flex-col gap-5 rounded-lg border border-border p-5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-text-muted">
            Recognition
          </h2>

          {/* Confidence Threshold */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-text-primary">
                Confidence Threshold
              </label>
              <span className="font-mono text-sm text-text-secondary">
                {(settings.confidenceThreshold * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={100}
              step={5}
              value={settings.confidenceThreshold * 100}
              onChange={(e) =>
                updateSetting("confidenceThreshold", Number(e.target.value) / 100)
              }
              className="w-full accent-accent"
            />
            <p className="text-xs text-text-muted">
              Predictions below this confidence are ignored.
            </p>
          </div>

          {/* Hold Duration */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-text-primary">
                Hold Duration
              </label>
              <span className="font-mono text-sm text-text-secondary">
                {holdDuration.toFixed(1)}s
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={30}
              step={1}
              value={settings.holdFrames}
              onChange={(e) =>
                updateSetting("holdFrames", Number(e.target.value))
              }
              className="w-full accent-accent"
            />
            <p className="text-xs text-text-muted">
              How long to hold a sign before it commits ({settings.holdFrames} frames at {settings.sendFps} FPS).
            </p>
          </div>

          {/* Send FPS */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-text-primary">
                Send Rate
              </label>
              <span className="font-mono text-sm text-text-secondary">
                {settings.sendFps} FPS
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={30}
              step={5}
              value={settings.sendFps}
              onChange={(e) =>
                updateSetting("sendFps", Number(e.target.value))
              }
              className="w-full accent-accent"
            />
            <p className="text-xs text-text-muted">
              Landmark frames sent to server per second.
            </p>
          </div>
        </section>

        {/* Speech */}
        <section className="flex flex-col gap-5 rounded-lg border border-border p-5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-text-muted">
            Speech
          </h2>

          {/* TTS Enabled */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-text-primary">
                Text-to-Speech
              </label>
              <p className="text-xs text-text-muted">
                Speak recognised text aloud.
              </p>
            </div>
            <button
              onClick={() => updateSetting("ttsEnabled", !settings.ttsEnabled)}
              className={`relative h-6 w-11 rounded-full transition-colors ${
                settings.ttsEnabled ? "bg-accent" : "bg-border-strong"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  settings.ttsEnabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* TTS Rate */}
          {settings.ttsEnabled && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-text-primary">
                  Speech Rate
                </label>
                <span className="font-mono text-sm text-text-secondary">
                  {settings.ttsRate.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={200}
                step={10}
                value={settings.ttsRate * 100}
                onChange={(e) =>
                  updateSetting("ttsRate", Number(e.target.value) / 100)
                }
                className="w-full accent-accent"
              />
            </div>
          )}
        </section>

        {/* Display */}
        <section className="flex flex-col gap-5 rounded-lg border border-border p-5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-text-muted">
            Display
          </h2>

          {/* Show Landmarks */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-text-primary">
                Show Landmarks
              </label>
              <p className="text-xs text-text-muted">
                Coloured dots on detected hands.
              </p>
            </div>
            <button
              onClick={() =>
                updateSetting("showLandmarks", !settings.showLandmarks)
              }
              className={`relative h-6 w-11 rounded-full transition-colors ${
                settings.showLandmarks ? "bg-accent" : "bg-border-strong"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  settings.showLandmarks ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Show Confidence */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-text-primary">
                Show Confidence Meter
              </label>
              <p className="text-xs text-text-muted">
                Confidence bar below predictions.
              </p>
            </div>
            <button
              onClick={() =>
                updateSetting("showConfidence", !settings.showConfidence)
              }
              className={`relative h-6 w-11 rounded-full transition-colors ${
                settings.showConfidence ? "bg-accent" : "bg-border-strong"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  settings.showConfidence ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </section>

        {/* Sign Language */}
        <section className="flex flex-col gap-5 rounded-lg border border-border p-5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-text-muted">
            Sign Language
          </h2>
          <div className="flex flex-col gap-3">
            {languages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => lang.available && handleLanguageSwitch(lang.code)}
                disabled={!lang.available || switchingLanguage}
                className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors ${
                  activeLanguage === lang.code
                    ? "border-accent bg-accent-subtle"
                    : lang.available
                      ? "border-border hover:border-border-strong"
                      : "border-border opacity-50"
                }`}
              >
                <div>
                  <span className="text-sm font-medium text-text-primary">{lang.name}</span>
                  <span className="ml-2 text-xs text-text-muted">{lang.alphabet}</span>
                </div>
                {!lang.available && (
                  <span className="rounded-full bg-surface-alt px-2 py-0.5 text-xs text-text-muted">
                    Coming soon
                  </span>
                )}
                {activeLanguage === lang.code && lang.available && (
                  <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-white">
                    Active
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>

        {/* TTS Language */}
        <section className="flex flex-col gap-5 rounded-lg border border-border p-5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-text-muted">
            Speech Language
          </h2>
          <p className="text-xs text-text-muted">
            Translate recognised text and speak in a different language.
          </p>
          <div className="grid grid-cols-5 gap-2">
            {TTS_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                onClick={() => updateSetting("ttsLanguage", lang.code)}
                className={`flex flex-col items-center gap-1 rounded-lg border px-3 py-2 text-center transition-colors ${
                  settings.ttsLanguage === lang.code
                    ? "border-accent bg-accent-subtle"
                    : "border-border hover:border-border-strong"
                }`}
              >
                <span className="text-xs font-medium text-text-primary">{lang.flag}</span>
                <span className="text-xs text-text-secondary">{lang.name}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Tutorial */}
        <section className="flex flex-col gap-5 rounded-lg border border-border p-5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-text-muted">
            Tutorial
          </h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-text-primary">Onboarding Tutorial</p>
              <p className="text-xs text-text-muted">Replay the welcome walkthrough.</p>
            </div>
            <button
              onClick={() => {
                resetOnboarding();
                window.location.href = "/practice";
              }}
              className="rounded-md border border-border px-4 py-2 text-sm font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
            >
              Replay Tutorial
            </button>
          </div>
        </section>

        {/* Reset */}
        <div className="flex justify-end">
          <button
            onClick={resetToDefaults}
            className="rounded-md border border-border px-4 py-2 text-sm font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
          >
            Reset to Defaults
          </button>
        </div>
      </main>
    </div>
  );
}
