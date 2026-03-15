"use client";

interface RecordingIndicatorProps {
  isRecording: boolean;
  isProcessing?: boolean;
  progress: number;
  frameCount: number;
  totalFrames: number;
}

export function RecordingIndicator({
  isRecording,
  isProcessing = false,
  progress,
  frameCount,
  totalFrames,
}: RecordingIndicatorProps) {
  if (!isRecording && !isProcessing) return null;

  return (
    <div
      className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2"
      role="status"
      aria-label={
        isProcessing
          ? "Processing sign..."
          : `Recording frame ${frameCount} of ${totalFrames}`
      }
    >
      <span className="relative flex h-3 w-3">
        <span
          className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
            isProcessing ? "animate-pulse bg-accent" : "animate-ping bg-red-400"
          }`}
        />
        <span
          className={`relative inline-flex h-3 w-3 rounded-full ${
            isProcessing ? "bg-accent" : "bg-red-500"
          }`}
        />
      </span>
      <span className="text-sm font-medium text-text-primary">
        {isProcessing
          ? "Processing..."
          : `Recording ${frameCount}/${totalFrames}`}
      </span>
      {!isProcessing && (
        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-border">
          <div
            className="h-full rounded-full bg-accent transition-all duration-100"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
