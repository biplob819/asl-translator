"use client";

interface RecognisedTextProps {
  sign: string | null;
  confidence: number | null;
  confidenceThreshold: number;
}

/**
 * Large letter display for the currently recognised sign.
 * Hidden when confidence is below threshold.
 */
export function RecognisedText({ sign, confidence, confidenceThreshold }: RecognisedTextProps) {
  if (!sign || confidence === null || confidence < confidenceThreshold) {
    return (
      <div className="flex h-32 items-center justify-center rounded-lg border border-border">
        <span className="text-sm text-text-muted">
          Sign a letter to see recognition
        </span>
      </div>
    );
  }

  return (
    <div
      className="flex h-32 flex-col items-center justify-center gap-2 rounded-lg border border-border"
      aria-live="polite"
      aria-atomic="true"
    >
      <span className="font-mono text-4xl font-semibold text-text-primary break-words sm:text-5xl md:text-6xl">
        {sign}
      </span>
      <span className="text-xs text-text-muted">
        {(confidence * 100).toFixed(0)}% confidence
      </span>
    </div>
  );
}
