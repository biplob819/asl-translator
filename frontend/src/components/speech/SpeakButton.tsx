"use client";

interface SpeakButtonProps {
  text: string;
  onSpeak: (text: string) => void;
  onStop: () => void;
  isSpeaking: boolean;
  disabled?: boolean;
}

/**
 * Button that reads the text buffer aloud via Web Speech API.
 * Toggles between "Speak" and "Stop" states.
 */
export function SpeakButton({
  text,
  onSpeak,
  onStop,
  isSpeaking,
  disabled = false,
}: SpeakButtonProps) {
  return (
    <button
      onClick={() => (isSpeaking ? onStop() : onSpeak(text))}
      disabled={disabled || !text.trim()}
      aria-label={isSpeaking ? "Stop speaking" : "Speak text aloud"}
      className={`rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        isSpeaking
          ? "border border-error bg-error-subtle text-error"
          : "bg-accent text-white hover:bg-accent-hover"
      }`}
    >
      {isSpeaking ? "Stop" : "Speak"}
    </button>
  );
}
