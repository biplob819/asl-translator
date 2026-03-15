"use client";

interface TextBufferProps {
  text: string;
  onClear: () => void;
}

/**
 * Displays accumulated text with a blinking cursor.
 * "Clear All" button appears when text is non-empty.
 */
export function TextBuffer({ text, onClear }: TextBufferProps) {
  return (
    <div className="flex min-h-[80px] flex-col gap-3 rounded-lg border border-border bg-background p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-text-muted">
          Accumulated Text
        </span>
        {text.length > 0 && (
          <button
            onClick={onClear}
            className="rounded-md px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-error-subtle hover:text-error"
          >
            Clear All
          </button>
        )}
      </div>
      <div className="flex min-h-[36px] items-center font-mono text-2xl font-semibold text-text-primary" aria-live="polite" aria-atomic="true">
        {text.length > 0 ? (
          <>
            <span>{text}</span>
            <span className="ml-0.5 inline-block h-7 w-0.5 animate-pulse bg-text-primary" />
          </>
        ) : (
          <span className="text-base font-normal text-text-muted">
            Sign letters to build text...
          </span>
        )}
      </div>
    </div>
  );
}
