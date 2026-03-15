"use client";

import { useCallback, useEffect, useState } from "react";

interface LightingWarningProps {
  isLowLight: boolean;
}

const DISMISS_COOLDOWN_MS = 30_000;

/**
 * Amber banner warning when lighting is too dark.
 * Auto-dismisses when lighting improves. Manual dismiss has 30s cooldown.
 */
export function LightingWarning({ isLowLight }: LightingWarningProps) {
  const [manualDismiss, setManualDismiss] = useState(false);

  useEffect(() => {
    if (!manualDismiss) return;
    const timer = setTimeout(() => setManualDismiss(false), DISMISS_COOLDOWN_MS);
    return () => clearTimeout(timer);
  }, [manualDismiss]);

  const handleDismiss = useCallback(() => {
    setManualDismiss(true);
  }, []);

  if (!isLowLight || manualDismiss) return null;

  return (
    <div
      className="absolute top-2 left-2 right-2 z-10 flex items-center justify-between rounded-md border border-warning/30 bg-warning-subtle px-3 py-2"
      role="alert"
    >
      <span className="text-xs font-medium text-warning">
        Low lighting detected — recognition may be less accurate
      </span>
      <button
        onClick={handleDismiss}
        className="ml-2 text-warning transition-colors hover:text-warning/70"
        aria-label="Dismiss lighting warning"
        title="Dismiss for 30 seconds"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
