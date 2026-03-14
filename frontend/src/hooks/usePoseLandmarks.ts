"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  PoseLandmarker,
  FilesetResolver,
  type PoseLandmarkerResult,
  type NormalizedLandmark,
} from "@mediapipe/tasks-vision";

/** Pose detection result exposed to components. */
export interface PoseDetection {
  /** 33 normalised landmarks (screen-space, 0-1) for overlay drawing. */
  landmarks: NormalizedLandmark[];
  /** 33 world landmarks flattened to 99 floats (x,y,z each). */
  worldLandmarksFlat: number[];
}

interface UsePoseLandmarksReturn {
  isLoaded: boolean;
  error: string | null;
  pose: PoseDetection | null;
  poseDetected: boolean;
  detectFromVideo: (video: HTMLVideoElement) => void;
}

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/wasm";

export function usePoseLandmarks(): UsePoseLandmarksReturn {
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pose, setPose] = useState<PoseDetection | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const vision = await FilesetResolver.forVisionTasks(WASM_URL);
        const landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        if (!cancelled) {
          landmarkerRef.current = landmarker;
          setIsLoaded(true);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load PoseLandmarker",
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

  const detectFromVideo = useCallback((video: HTMLVideoElement) => {
    const landmarker = landmarkerRef.current;
    if (!landmarker || video.readyState < 2) return;

    let result: PoseLandmarkerResult;
    try {
      result = landmarker.detectForVideo(video, performance.now());
    } catch {
      return;
    }

    if (result.landmarks.length > 0 && result.worldLandmarks.length > 0) {
      const screenLandmarks = result.landmarks[0];
      const worldLandmarks = result.worldLandmarks[0];

      const flat: number[] = [];
      for (const lm of worldLandmarks) {
        flat.push(lm.x, lm.y, lm.z);
      }

      setPose({
        landmarks: screenLandmarks,
        worldLandmarksFlat: flat,
      });
    } else {
      setPose(null);
    }
  }, []);

  return {
    isLoaded,
    error,
    pose,
    poseDetected: pose !== null,
    detectFromVideo,
  };
}
