"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  HandLandmarker,
  FilesetResolver,
  type HandLandmarkerResult,
  type NormalizedLandmark,
} from "@mediapipe/tasks-vision";

/** Per-hand detection result exposed to components. */
export interface HandDetection {
  /** 21 normalised landmarks (screen-space, 0-1 range) for overlay drawing. */
  landmarks: NormalizedLandmark[];
  /** 21 world landmarks (metres) flattened to 63 floats for classification. */
  worldLandmarksFlat: number[];
  /** "Left" or "Right" */
  handedness: string;
}

interface UseMediaPipeReturn {
  /** Whether the HandLandmarker model has loaded. */
  isLoaded: boolean;
  /** Loading or runtime error message, if any. */
  error: string | null;
  /** Detected hands from the most recent frame. */
  hands: HandDetection[];
  /** Whether at least one hand is detected. */
  handDetected: boolean;
  /** Attach this to the video element for detection. */
  detectFromVideo: (video: HTMLVideoElement) => void;
}

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/wasm";

export function useMediaPipe(): UseMediaPipeReturn {
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hands, setHands] = useState<HandDetection[]>([]);

  // Initialise HandLandmarker once on mount
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const vision = await FilesetResolver.forVisionTasks(WASM_URL);
        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        if (!cancelled) {
          landmarkerRef.current = landmarker;
          setIsLoaded(true);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load HandLandmarker",
          );
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, []);

  // Run detection on a video frame — called from requestAnimationFrame loop
  const detectFromVideo = useCallback((video: HTMLVideoElement) => {
    const landmarker = landmarkerRef.current;
    if (!landmarker || video.readyState < 2) return;

    let result: HandLandmarkerResult;
    try {
      result = landmarker.detectForVideo(video, performance.now());
    } catch {
      return; // skip frame on transient errors
    }

    const detected: HandDetection[] = [];
    const count = result.landmarks.length;

    for (let i = 0; i < count; i++) {
      const screenLandmarks = result.landmarks[i];
      const worldLandmarks = result.worldLandmarks[i];
      const handedness =
        result.handednesses[i]?.[0]?.categoryName ?? "Unknown";

      // Flatten world landmarks to 63 floats for classification
      const flat: number[] = [];
      for (const lm of worldLandmarks) {
        flat.push(lm.x, lm.y, lm.z);
      }

      detected.push({
        landmarks: screenLandmarks,
        worldLandmarksFlat: flat,
        handedness,
      });
    }

    setHands(detected);
  }, []);

  return {
    isLoaded,
    error,
    hands,
    handDetected: hands.length > 0,
    detectFromVideo,
  };
}
