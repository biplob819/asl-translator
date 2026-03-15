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
      className="rounded-md border border-border px-4 py-2 text-sm font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-40"
      aria-label="Save phrase to history"
    >
      {saved ? "Saved!" : saving ? "Saving..." : "Save Phrase"}
    </button>
  );
}
