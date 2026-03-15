"use client";

export type RecognitionMode = "fingerspelling" | "word" | "conversation";

const MODES: RecognitionMode[] = ["fingerspelling", "word", "conversation"];

interface ModeToggleProps {
  mode: RecognitionMode;
  onModeChange: (mode: RecognitionMode) => void;
  disabled?: boolean;
}

export function ModeToggle({ mode, onModeChange, disabled }: ModeToggleProps) {
  return (
    <div
      className="inline-flex rounded-full border border-border p-0.5"
      role="radiogroup"
      aria-label="Recognition mode"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          const currentIndex = MODES.indexOf(mode);
          const direction = e.key === "ArrowRight" ? 1 : -1;
          const nextIndex = (currentIndex + direction + MODES.length) % MODES.length;
          onModeChange(MODES[nextIndex]);
        }
      }}
    >
      <button
        onClick={() => onModeChange("fingerspelling")}
        disabled={disabled}
        role="radio"
        aria-checked={mode === "fingerspelling"}
        aria-label="Fingerspelling mode"
        className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
          mode === "fingerspelling"
            ? "bg-accent text-white"
            : "text-text-secondary hover:text-text-primary"
        } disabled:opacity-50`}
      >
        Fingerspelling
      </button>
      <button
        onClick={() => onModeChange("word")}
        disabled={disabled}
        role="radio"
        aria-checked={mode === "word"}
        aria-label="Word recognition mode"
        className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
          mode === "word"
            ? "bg-accent text-white"
            : "text-text-secondary hover:text-text-primary"
        } disabled:opacity-50`}
      >
        Word
      </button>
      <button
        onClick={() => onModeChange("conversation")}
        disabled={disabled}
        role="radio"
        aria-checked={mode === "conversation"}
        aria-label="Conversation mode: continuous recognition with auto-punctuation"
        className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
          mode === "conversation"
            ? "bg-accent text-white"
            : "text-text-secondary hover:text-text-primary"
        } disabled:opacity-50`}
      >
        Conversation
      </button>
    </div>
  );
}
