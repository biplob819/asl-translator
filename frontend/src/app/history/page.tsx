"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchHistory, deleteHistoryEntry, clearHistory } from "@/lib/api";
import { useSpeech } from "@/hooks/useSpeech";
import { HistoryList } from "@/components/history/HistoryList";
import type { HistoryEntry } from "@/types/api";

export default function HistoryPage() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const speech = useSpeech();

  const loadHistory = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await fetchHistory();
      setEntries(data);
      setError(null);
    } catch {
      setError("Failed to load history");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleDelete = useCallback(async (id: string) => {
    try {
      await deleteHistoryEntry(id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
    } catch {
      setError("Failed to delete entry");
    }
  }, []);

  const handleClearAll = useCallback(async () => {
    try {
      await clearHistory();
      setEntries([]);
    } catch {
      setError("Failed to clear history");
    }
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background">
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
            href="/settings"
            className="rounded-md px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-accent-subtle hover:text-text-primary"
          >
            Settings
          </a>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">History</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Saved phrases from your practice sessions.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-error/30 bg-error-subtle px-4 py-3 text-sm text-error" role="alert">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <span className="text-sm text-text-muted">Loading history...</span>
          </div>
        ) : (
          <HistoryList
            entries={entries}
            onSpeak={speech.speak}
            onDelete={handleDelete}
            onClearAll={handleClearAll}
          />
        )}
      </main>
    </div>
  );
}
