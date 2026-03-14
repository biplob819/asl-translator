"use client";

interface CameraPermissionErrorProps {
  onRetry: () => void;
}

/**
 * Shown when camera permission is denied.
 * Explains why the camera is needed and offers a retry button.
 */
export function CameraPermissionError({ onRetry }: CameraPermissionErrorProps) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 rounded-lg border border-error/20 bg-error-subtle p-8"
      style={{ aspectRatio: "16 / 9" }}
      role="alert"
    >
      <h2 className="text-base font-semibold text-error">
        Camera Access Required
      </h2>
      <p className="max-w-md text-center text-sm text-text-secondary">
        Camera access is required for sign language recognition. Your video
        never leaves the browser — only hand landmark coordinates are processed.
      </p>
      <button
        onClick={onRetry}
        className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
      >
        Try Again
      </button>
    </div>
  );
}
