"use client";

interface ConfidenceMeterProps {
  confidence: number | null;
  threshold: number;
  inferenceMs: number | null;
}

/**
 * Horizontal bar showing prediction confidence.
 * Bar colour changes based on threshold: green above, grey below.
 */
export function ConfidenceMeter({ confidence, threshold, inferenceMs }: ConfidenceMeterProps) {
  const pct = confidence !== null ? Math.round(confidence * 100) : 0;
  const aboveThreshold = confidence !== null && confidence >= threshold;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-text-secondary">Confidence</span>
        <div className="flex items-center gap-3">
          {inferenceMs !== null && (
            <span className="text-text-muted">{inferenceMs.toFixed(1)}ms</span>
          )}
          <span className={aboveThreshold ? "font-medium text-success" : "text-text-muted"}>
            {pct}%
          </span>
        </div>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-accent-subtle">
        <div
          className={`h-full rounded-full transition-all duration-150 ${
            aboveThreshold ? "bg-success" : "bg-text-muted"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
