"use client";

import { useEffect, useRef } from "react";
import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import {
  HAND_CONNECTIONS,
  LANDMARK_FINGER,
  FINGER_COLORS,
  LANDMARK_RADIUS,
  CONNECTION_WIDTH,
} from "@/lib/landmarks";

interface LandmarkOverlayProps {
  /** 21 screen-space landmarks per hand (0-1 normalised). */
  handsLandmarks: NormalizedLandmark[][];
  /** Width of the video element in pixels. */
  videoWidth: number;
  /** Height of the video element in pixels. */
  videoHeight: number;
}

/**
 * Canvas overlay that draws coloured dots and connections on detected hands.
 * Positioned absolutely over the webcam feed (parent must be relative).
 */
export function LandmarkOverlay({
  handsLandmarks,
  videoWidth,
  videoHeight,
}: LandmarkOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Match canvas resolution to video
    canvas.width = videoWidth;
    canvas.height = videoHeight;

    ctx.clearRect(0, 0, videoWidth, videoHeight);

    for (const landmarks of handsLandmarks) {
      // Draw connections first (behind dots)
      ctx.lineWidth = CONNECTION_WIDTH;
      for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
        const start = landmarks[startIdx];
        const end = landmarks[endIdx];
        if (!start || !end) continue;

        // Mirrored: x is flipped (1 - x) to match the mirrored webcam
        const sx = (1 - start.x) * videoWidth;
        const sy = start.y * videoHeight;
        const ex = (1 - end.x) * videoWidth;
        const ey = end.y * videoHeight;

        const finger = LANDMARK_FINGER[startIdx];
        ctx.strokeStyle = FINGER_COLORS[finger] ?? "#FFFFFF";
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      // Draw landmark dots
      ctx.globalAlpha = 1.0;
      for (let i = 0; i < landmarks.length; i++) {
        const lm = landmarks[i];
        if (!lm) continue;

        const x = (1 - lm.x) * videoWidth;
        const y = lm.y * videoHeight;
        const finger = LANDMARK_FINGER[i];
        const color = FINGER_COLORS[finger] ?? "#FFFFFF";

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, LANDMARK_RADIUS, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }, [handsLandmarks, videoWidth, videoHeight]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute left-0 top-0 h-full w-full rounded-lg"
    />
  );
}
