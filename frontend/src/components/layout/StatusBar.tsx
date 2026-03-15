"use client";

interface StatusBarProps {
  modelStatus: "loading" | "ready" | "error";
  modelLabel: string;
  isConnected: boolean;
  wsError: string | null;
}

export function StatusBar({
  modelStatus,
  modelLabel,
  isConnected,
  wsError,
}: StatusBarProps) {
  return (
    <div
      className="flex items-center gap-4 text-sm"
      role="status"
      aria-label="System status"
    >
      {/* Model status */}
      <div className="flex items-center gap-2">
        <span
          className={`inline-block h-2 w-2 rounded-full ${
            modelStatus === "ready"
              ? "bg-success"
              : modelStatus === "loading"
                ? "bg-warning"
                : "bg-error"
          }`}
        />
        <span className="text-text-secondary">
          {modelStatus === "error" ? "Model error" : modelLabel}
        </span>
      </div>

      {/* Connection status */}
      <div className="flex items-center gap-2">
        <span
          className={`inline-block h-2 w-2 rounded-full ${
            isConnected ? "bg-success" : "bg-error"
          }`}
        />
        <span className="text-text-secondary">
          {isConnected ? "Connected" : "Disconnected"}
        </span>
      </div>

      {/* WebSocket error */}
      {wsError && (
        <span className="text-xs text-error" role="alert" aria-live="assertive">
          {wsError}
        </span>
      )}
    </div>
  );
}
