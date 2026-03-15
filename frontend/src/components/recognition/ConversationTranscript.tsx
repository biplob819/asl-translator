"use client";

import { useCallback, useEffect, useRef } from "react";
import type { TranscriptItem } from "@/hooks/useConversation";

interface ConversationTranscriptProps {
  transcript: TranscriptItem[];
  transcriptText: string;
  onClear: () => void;
}

export function ConversationTranscript({
  transcript,
  transcriptText,
  onClear,
}: ConversationTranscriptProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);

  // Track scroll position
  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    isNearBottomRef.current = scrollHeight - scrollTop - clientHeight < 50;
  }, []);

  // Only auto-scroll if user was near bottom
  useEffect(() => {
    if (scrollRef.current && isNearBottomRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript.length]);

  if (transcript.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-surface p-5">
        <p className="text-center text-sm text-text-muted">
          Start signing to see your conversation transcript appear here...
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-surface">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <span className="text-xs font-medium text-text-secondary">Transcript</span>
        <button
          onClick={onClear}
          className="rounded-md px-2 py-1 text-xs text-text-muted transition-colors hover:bg-accent-subtle hover:text-text-primary"
          aria-label="Clear transcript"
        >
          Clear
        </button>
      </div>

      {/* Transcript text display */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="max-h-48 overflow-y-auto px-4 py-3"
        aria-live="polite"
        aria-label="Conversation transcript"
      >
        <p className="font-mono text-lg leading-relaxed text-text-primary">
          {transcriptText || "\u00A0"}
        </p>
      </div>

      {/* Recent items as badges */}
      <div className="flex flex-wrap gap-1 border-t border-border px-4 py-2">
        {transcript.slice(-10).map((item) => (
          <span
            key={item.id}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
              item.action === "letter"
                ? "bg-accent-subtle text-text-primary"
                : item.action === "word"
                  ? "bg-success-subtle text-success"
                  : "bg-surface-alt text-text-muted"
            }`}
          >
            {item.action === "punctuation" ? (
              item.text === ". " ? "." : "\u23B5"
            ) : (
              <>
                {item.text}
                {item.confidence != null && (
                  <span className="text-text-muted">
                    {Math.round(item.confidence * 100)}%
                  </span>
                )}
              </>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
