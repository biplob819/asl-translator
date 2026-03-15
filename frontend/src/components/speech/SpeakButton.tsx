"use client";

interface SpeakButtonProps {
  text: string;
  onSpeak: (text: string) => void;
  onStop: () => void;
  isSpeaking: boolean;
  disabled?: boolean;
  ttsSupported?: boolean;
  language?: string;
}

/**
 * Button that reads the text buffer aloud via Web Speech API.
 * Shows fallback when TTS unavailable. Shows target language when non-English.
 */
export function SpeakButton({
  text,
  onSpeak,
  onStop,
  isSpeaking,
  disabled = false,
  ttsSupported = true,
  language,
}: SpeakButtonProps) {
  if (!ttsSupported) {
    return (
      <div className="rounded-md border border-border px-4 py-2 text-xs text-text-muted">
        Text-to-Speech not available in this browser. Try Chrome or Edge.
      </div>
    );
  }

  const label =
    language && language !== "en"
      ? `Speak in ${language.toUpperCase()}`
      : "Speak";

  return (
    <button
      onClick={() => (isSpeaking ? onStop() : onSpeak(text))}
      disabled={disabled || !text.trim()}
      aria-label={isSpeaking ? "Stop speaking" : label}
      className={`rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        isSpeaking
          ? "border border-error bg-error-subtle text-error"
          : "bg-accent text-white hover:bg-accent-hover"
      }`}
    >
      {isSpeaking ? "Stop" : label}
    </button>
  );
}
