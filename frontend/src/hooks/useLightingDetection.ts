"use client";

import { useEffect, useRef, useState } from "react";

const SAMPLE_INTERVAL_MS = 2000;
const LOW_LIGHT_THRESHOLD = 60; // 0-255 scale
const CANVAS_WIDTH = 160;
const CANVAS_HEIGHT = 120;

/**
 * Samples webcam brightness every 2s via offscreen canvas.
 * Returns true when average luminance is below threshold.
 */
export function useLightingDetection(
  videoRef: React.RefObject<HTMLVideoElement | null>,
): { isLowLight: boolean } {
  const [isLowLight, setIsLowLight] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    canvasRef.current = canvas;
    ctxRef.current = canvas.getContext("2d", { willReadFrequently: true });

    const interval = setInterval(() => {
      const video = videoRef.current;
      const ctx = ctxRef.current;
      if (!video || !ctx || video.readyState < 2) return;

      ctx.drawImage(video, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      const imageData = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      const data = imageData.data;

      // Sample every 4th pixel (stride 16 in RGBA) for speed
      let totalLuminance = 0;
      let sampleCount = 0;
      for (let i = 0; i < data.length; i += 16) {
        totalLuminance += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        sampleCount++;
      }

      const avgLuminance = sampleCount > 0 ? totalLuminance / sampleCount : 255;
      setIsLowLight(avgLuminance < LOW_LIGHT_THRESHOLD);
    }, SAMPLE_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [videoRef]);

  return { isLowLight };
}
