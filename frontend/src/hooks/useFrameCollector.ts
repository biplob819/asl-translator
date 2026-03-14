"use client";

import { useCallback, useRef, useState } from "react";

const TARGET_FRAMES = 10; // Match training data (10 mean-aggregated frames)
const RAW_FRAMES_PER_MEAN = 3; // Collect 30 raw frames, average groups of 3
const RAW_FRAME_COUNT = TARGET_FRAMES * RAW_FRAMES_PER_MEAN; // 30

interface UseFrameCollectorReturn {
  /** Whether recording is in progress. */
  isRecording: boolean;
  /** Current frame count (0-30). */
  frameCount: number;
  /** Total frames needed. */
  totalFrames: number;
  /** Progress 0-1. */
  progress: number;
  /** Add a frame of landmarks. Returns 10 mean-aggregated frames when ready. */
  addFrame: (landmarks: number[]) => number[][] | null;
  /** Reset the collector. */
  reset: () => void;
}

/**
 * Collects 30 raw landmark frames, averages them into 10 mean frames
 * (groups of 3), matching the gislr-mean-agg training format.
 *
 * Each frame is 225 floats (75 landmarks x 3 coords: left_hand + pose + right_hand).
 */
export function useFrameCollector(): UseFrameCollectorReturn {
  const framesRef = useRef<number[][]>([]);
  const [frameCount, setFrameCount] = useState(0);
  const [isRecording, setIsRecording] = useState(false);

  const addFrame = useCallback((landmarks: number[]): number[][] | null => {
    if (landmarks.length !== 225) return null;

    const frames = framesRef.current;
    frames.push(landmarks);
    const count = frames.length;
    setFrameCount(count);

    if (count === 1) {
      setIsRecording(true);
    }

    if (count >= RAW_FRAME_COUNT) {
      // Average groups of 3 frames into 10 mean frames
      const meanFrames: number[][] = [];
      for (let i = 0; i < TARGET_FRAMES; i++) {
        const start = i * RAW_FRAMES_PER_MEAN;
        const group = frames.slice(start, start + RAW_FRAMES_PER_MEAN);
        const mean = new Array(225).fill(0);
        for (const frame of group) {
          for (let j = 0; j < 225; j++) {
            mean[j] += frame[j] / RAW_FRAMES_PER_MEAN;
          }
        }
        meanFrames.push(mean);
      }

      // Reset
      framesRef.current = [];
      setFrameCount(0);
      setIsRecording(false);

      return meanFrames;
    }

    return null;
  }, []);

  const reset = useCallback(() => {
    framesRef.current = [];
    setFrameCount(0);
    setIsRecording(false);
  }, []);

  return {
    isRecording,
    frameCount,
    totalFrames: RAW_FRAME_COUNT,
    progress: frameCount / RAW_FRAME_COUNT,
    addFrame,
    reset,
  };
}
