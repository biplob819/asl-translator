"use client";

import { useCallback, useState } from "react";
import { saveHistory } from "@/lib/api";

interface SavePhraseButtonProps {
  text: string;
  mode: string;
  confidence: number;
  signsCount: number;
  disabled?: boolean;
}

export function SavePhraseButton({
  text,
  mode,
  confidence,
  signsCount,
  disabled = false,
}: SavePhraseButtonProps) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = useCallback(async () => {
    if (!text.trim() || saving) return;
    setSaving(true);
    try {
      await saveHistory({
        text: text.trim(),
        mode,
        confidence_avg: confidence,
        signs_count: signsCount,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      // Non-critical — silently fail
    } finally {
      setSaving(false);
    }
  }, [text, mode, confidence, signsCount, saving]);

  return (
    <button
      onClick={handleSave}
      disabled={disabled || !text.trim() || saving}
      className={`rounded-md px-4 py-2 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
        saved
          ? "border border-success bg-success-subtle text-success"
          : "border border-border text-text-secondary hover:border-border-strong hover:text-text-primary"
      }`}
      aria-label="Save phrase to history"
    >
      {saved ? (
        <span className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path
              d="M2 7l3.5 3.5L12 3"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Saved!
        </span>
      ) : saving ? (
        "Saving..."
      ) : (
        "Save Phrase"
      )}
    </button>
  );
}
