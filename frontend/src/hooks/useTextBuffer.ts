"use client";

import { useCallback, useRef, useState } from "react";

interface UseTextBufferOptions {
  holdFrames: number;
  confidenceThreshold: number;
  onLetterCommitted?: (letter: string) => void;
  onSpaceCommitted?: () => void;
}

interface UseTextBufferReturn {
  /** Accumulated text so far. */
  buffer: string;
  /** Progress toward committing the current sign (0–1). */
  progress: number;
  /** The sign currently being held. */
  currentHold: string | null;
  /** Manually append a character to the buffer. */
  appendChar: (char: string) => void;
  /** Delete the last character from the buffer. */
  deleteChar: () => void;
  /** Clear the entire buffer. */
  clearAll: () => void;
  /** Feed a prediction into the hold-to-confirm logic. */
  onPrediction: (sign: string, confidence: number) => void;
}

export function useTextBuffer(options: UseTextBufferOptions): UseTextBufferReturn {
  const { holdFrames, confidenceThreshold, onLetterCommitted, onSpaceCommitted } =
    options;

  const [buffer, setBuffer] = useState("");
  const [progress, setProgress] = useState(0);
  const [currentHold, setCurrentHold] = useState<string | null>(null);

  // Refs for tracking consecutive predictions without causing re-renders
  const consecutiveCountRef = useRef(0);
  const lastSignRef = useRef<string | null>(null);
  const committedRef = useRef(false);

  const appendChar = useCallback((char: string) => {
    setBuffer((prev) => prev + char);
  }, []);

  const deleteChar = useCallback(() => {
    setBuffer((prev) => prev.slice(0, -1));
  }, []);

  const clearAll = useCallback(() => {
    setBuffer("");
    setProgress(0);
    setCurrentHold(null);
    consecutiveCountRef.current = 0;
    lastSignRef.current = null;
    committedRef.current = false;
  }, []);

  const onPrediction = useCallback(
    (sign: string, confidence: number) => {
      const normalised = sign.toLowerCase();

      // Ignore "nothing" sign
      if (normalised === "nothing") {
        // Reset hold tracking
        consecutiveCountRef.current = 0;
        lastSignRef.current = null;
        committedRef.current = false;
        setProgress(0);
        setCurrentHold(null);
        return;
      }

      // Below confidence threshold — don't count
      if (confidence < confidenceThreshold) {
        consecutiveCountRef.current = 0;
        lastSignRef.current = null;
        committedRef.current = false;
        setProgress(0);
        setCurrentHold(null);
        return;
      }

      // Same sign as last frame — increment counter
      if (normalised === lastSignRef.current) {
        if (committedRef.current) {
          // Already committed this sign, keep progress full
          setProgress(1);
          return;
        }

        consecutiveCountRef.current += 1;
        const currentProgress = Math.min(
          consecutiveCountRef.current / holdFrames,
          1,
        );
        setProgress(currentProgress);
        setCurrentHold(normalised);

        // Check if we've reached the hold threshold
        if (consecutiveCountRef.current >= holdFrames) {
          committedRef.current = true;

          if (normalised === "space") {
            setBuffer((prev) => prev + " ");
            onSpaceCommitted?.();
          } else if (normalised === "del" || normalised === "delete") {
            setBuffer((prev) => prev.slice(0, -1));
          } else {
            setBuffer((prev) => prev + normalised);
            onLetterCommitted?.(normalised);
          }
        }
      } else {
        // Different sign — reset tracking
        consecutiveCountRef.current = 1;
        lastSignRef.current = normalised;
        committedRef.current = false;
        const currentProgress = Math.min(1 / holdFrames, 1);
        setProgress(currentProgress);
        setCurrentHold(normalised);
      }
    },
    [holdFrames, confidenceThreshold, onLetterCommitted, onSpaceCommitted],
  );

  return {
    buffer,
    progress,
    currentHold,
    appendChar,
    deleteChar,
    clearAll,
    onPrediction,
  };
}
