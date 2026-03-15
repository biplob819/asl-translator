"use client";

import { useEffect, useState } from "react";

interface CompatCheck {
  name: string;
  supported: boolean;
}

export function BrowserCompat() {
  const [issues, setIssues] = useState<CompatCheck[]>([]);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const checks: CompatCheck[] = [
      {
        name: "WebSocket",
        supported: typeof WebSocket !== "undefined",
      },
      {
        name: "Camera (getUserMedia)",
        supported:
          typeof navigator !== "undefined" &&
          !!navigator.mediaDevices?.getUserMedia,
      },
      {
        name: "WebAssembly",
        supported: typeof WebAssembly !== "undefined",
      },
    ];

    const failed = checks.filter((c) => !c.supported);
    if (failed.length > 0) {
      setIssues(failed);
    }
  }, []);

  if (dismissed || issues.length === 0) return null;

  return (
    <div
      className="rounded-lg border border-error/30 bg-error-subtle px-4 py-3"
      role="alert"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-error">
            Browser compatibility issue
          </p>
          <p className="mt-1 text-xs text-error/70">
            Missing:{" "}
            {issues.map((i) => i.name).join(", ")}. Please use a modern
            browser (Chrome, Edge, or Firefox).
          </p>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="ml-2 text-error/50 transition-colors hover:text-error"
          aria-label="Dismiss compatibility warning"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path
              d="M3 3l8 8M11 3l-8 8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
