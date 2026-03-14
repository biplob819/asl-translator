"use client";

export type RecognitionMode = "fingerspelling" | "word";

interface ModeToggleProps {
  mode: RecognitionMode;
  onModeChange: (mode: RecognitionMode) => void;
  disabled?: boolean;
}

export function ModeToggle({ mode, onModeChange, disabled }: ModeToggleProps) {
  return (
    <div className="inline-flex rounded-full border border-neutral-300 p-0.5">
      <button
        onClick={() => onModeChange("fingerspelling")}
        disabled={disabled}
        className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
          mode === "fingerspelling"
            ? "bg-neutral-900 text-white"
            : "text-neutral-600 hover:text-neutral-900"
        } disabled:opacity-50`}
      >
        Fingerspelling
      </button>
      <button
        onClick={() => onModeChange("word")}
        disabled={disabled}
        className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
          mode === "word"
            ? "bg-neutral-900 text-white"
            : "text-neutral-600 hover:text-neutral-900"
        } disabled:opacity-50`}
      >
        Word
      </button>
    </div>
  );
}
