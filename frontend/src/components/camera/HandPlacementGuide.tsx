"use client";

import { useEffect, useState } from "react";

interface HandPlacementGuideProps {
  handDetected: boolean;
}

/**
 * Semi-transparent SVG hand silhouette overlay on the video feed.
 * Fades out after first successful hand detection.
 */
export function HandPlacementGuide({ handDetected }: HandPlacementGuideProps) {
  const [dismissed, setDismissed] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (handDetected && !dismissed) {
      setFading(true);
      const timer = setTimeout(() => setDismissed(true), 500);
      return () => clearTimeout(timer);
    }
  }, [handDetected, dismissed]);

  if (dismissed) return null;

  return (
    <div
      className={`absolute inset-0 flex flex-col items-center justify-center pointer-events-none transition-opacity duration-500 ${
        fading ? "opacity-0" : "opacity-100"
      }`}
      aria-hidden="true"
    >
      {/* SVG open hand silhouette ("5" handshape) — stroke only */}
      <svg
        width="160"
        height="200"
        viewBox="0 0 160 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-text-muted opacity-25"
      >
        {/* Palm */}
        <ellipse cx="80" cy="130" rx="45" ry="50" stroke="currentColor" strokeWidth="2" />
        {/* Thumb */}
        <path d="M35 120 Q15 100 25 70 Q30 55 40 60 Q50 65 45 85 L42 110" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        {/* Index finger */}
        <path d="M55 82 L50 30 Q50 15 58 15 Q66 15 66 30 L63 82" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        {/* Middle finger */}
        <path d="M68 80 L66 22 Q66 5 75 5 Q84 5 84 22 L82 80" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        {/* Ring finger */}
        <path d="M88 82 L90 28 Q90 12 98 12 Q106 12 105 28 L100 82" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        {/* Pinky */}
        <path d="M105 90 L110 42 Q110 28 117 30 Q124 32 122 46 L115 90" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        {/* Wrist */}
        <path d="M45 175 Q80 190 115 175" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <p className="mt-3 text-sm font-medium text-text-muted opacity-70">
        Position your hand in the frame
      </p>
    </div>
  );
}
