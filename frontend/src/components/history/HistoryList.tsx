"use client";

import { useCallback, useState } from "react";
import type { HistoryEntry } from "@/types/api";

interface HistoryListProps {
  entries: HistoryEntry[];
  onSpeak: (text: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryList({ entries, onSpeak, onDelete, onClearAll }: HistoryListProps) {
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const [confirmingClearAll, setConfirmingClearAll] = useState(false);

  const handleDelete = useCallback((id: string) => {
    if (confirmingDelete === id) {
      onDelete(id);
      setConfirmingDelete(null);
    } else {
      setConfirmingDelete(id);
      setTimeout(() => setConfirmingDelete(null), 3000);
    }
  }, [confirmingDelete, onDelete]);

  const handleClearAll = useCallback(() => {
    if (confirmingClearAll) {
      onClearAll();
      setConfirmingClearAll(false);
    } else {
      setConfirmingClearAll(true);
      setTimeout(() => setConfirmingClearAll(false), 3000);
    }
  }, [confirmingClearAll, onClearAll]);

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border p-12 text-center">
        <p className="text-sm text-text-secondary">No saved phrases yet.</p>
        <p className="text-xs text-text-muted">
          Start practising to build your vocabulary.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Screen reader announcement for delete confirmations */}
      <div aria-live="assertive" className="sr-only">
        {confirmingDelete && "Press delete again to confirm removal"}
        {confirmingClearAll && "Press clear all again to confirm"}
      </div>

      {entries.map((entry) => (
        <div
          key={entry.id}
          className="flex items-start justify-between gap-4 rounded-lg border border-border p-4"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="truncate font-mono text-lg font-semibold text-text-primary">
              {entry.text}
            </p>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-accent-subtle px-2 py-0.5 text-xs font-medium text-text-primary">
                {entry.mode}
              </span>
              <span className="text-xs text-text-muted">
                {(entry.confidence_avg * 100).toFixed(0)}% confidence
              </span>
              <span className="text-xs text-text-muted">
                {new Date(entry.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={() => onSpeak(entry.text)}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-accent-subtle hover:text-text-primary"
              aria-label={`Speak: ${entry.text}`}
            >
              Speak
            </button>
            <button
              onClick={() => handleDelete(entry.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                confirmingDelete === entry.id
                  ? "bg-error-subtle text-error"
                  : "text-text-secondary hover:bg-error-subtle hover:text-error"
              }`}
              aria-label={`Delete: ${entry.text}`}
            >
              {confirmingDelete === entry.id ? "Confirm?" : "Delete"}
            </button>
          </div>
        </div>
      ))}

      <div className="flex justify-end pt-2">
        <button
          onClick={handleClearAll}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            confirmingClearAll
              ? "border border-error/30 bg-error-subtle text-error"
              : "border border-border text-text-secondary hover:border-border-strong hover:text-text-primary"
          }`}
        >
          {confirmingClearAll ? "Confirm Clear All?" : "Clear All"}
        </button>
      </div>
    </div>
  );
}
