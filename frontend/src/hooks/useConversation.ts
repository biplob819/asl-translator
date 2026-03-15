"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";
const MAX_RECONNECT_DELAY = 16000;

// Motion detection thresholds
const VELOCITY_THRESHOLD = 0.015; // Euclidean distance per frame — below this = "static"
const STATIC_FRAMES_FOR_FINGERSPELLING = 5; // consecutive static frames to trigger fingerspelling
const MOTION_FRAMES_FOR_WORD = 8; // consecutive motion frames to start word collection
const PAUSE_CHECK_INTERVAL_MS = 500; // how often to send pause checks

// Word frame collection constants (module-scope to avoid useCallback dep churn)
const RAW_FRAMES_PER_MEAN = 3;
const TARGET_FRAMES = 10;
const RAW_FRAME_COUNT = TARGET_FRAMES * RAW_FRAMES_PER_MEAN; // 30

export interface TranscriptItem {
  id: string;
  action: "letter" | "word" | "punctuation";
  text: string;
  confidence?: number;
  inference_ms?: number;
  timestamp: number;
}

interface UseConversationReturn {
  isConnected: boolean;
  transcript: TranscriptItem[];
  /** Current detection mode within conversation (auto-detected). */
  subMode: "idle" | "fingerspelling" | "word-collecting";
  /** Number of word frames collected so far. */
  wordFrameCount: number;
  /** Total word frames needed. */
  wordFrameTotal: number;
  error: string | null;
  /** Feed hand landmarks each frame — hook decides what to do. */
  feedLandmarks: (
    handLandmarksFlat: number[],
    handedness: string,
    poseLandmarksFlat: number[] | null,
    leftHandFlat: number[] | null,
    rightHandFlat: number[] | null,
  ) => void;
  /** Clear the transcript. */
  clearTranscript: () => void;
  /** Get the full transcript as a string. */
  transcriptText: string;
}

/**
 * Conversation mode hook.
 *
 * Automatically detects static vs. motion signing and dispatches
 * to the appropriate classifier via a single WebSocket.
 */
export function useConversation(): UseConversationReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectDelayRef = useRef(2000);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isConnected, setIsConnected] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptItem[]>([]);
  const [subMode, setSubMode] = useState<"idle" | "fingerspelling" | "word-collecting">("idle");
  const subModeRef = useRef<"idle" | "fingerspelling" | "word-collecting">("idle");
  const setSubModeSync = (m: "idle" | "fingerspelling" | "word-collecting") => {
    subModeRef.current = m;
    setSubMode(m);
  };
  const [wordFrameCount, setWordFrameCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Motion detection state (refs to avoid re-renders)
  const prevLandmarksRef = useRef<number[] | null>(null);
  const staticFrameCountRef = useRef(0);
  const motionFrameCountRef = useRef(0);

  // Word frame collection
  const wordFramesRef = useRef<number[][]>([]);

  // Pause detection
  const lastSendTimeRef = useRef(Date.now());
  const pauseIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Counter for unique IDs
  const idCounterRef = useRef(0);

  const connect = useCallback(() => {
    const url = `${WS_URL}/ws/conversation`;

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        setError(null);
        reconnectDelayRef.current = 2000;
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "transcript") {
            const item: TranscriptItem = {
              id: `t-${idCounterRef.current++}`,
              action: msg.action,
              text: msg.text,
              confidence: msg.confidence,
              inference_ms: msg.inference_ms,
              timestamp: Date.now(),
            };
            setTranscript((prev) => [...prev, item]);
          } else if (msg.type === "error") {
            setError(msg.message);
          }
        } catch {
          setError("Failed to parse server message");
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        wsRef.current = null;
        const delay = reconnectDelayRef.current;
        reconnectTimerRef.current = setTimeout(() => {
          reconnectDelayRef.current = Math.min(delay * 2, MAX_RECONNECT_DELAY);
          connect();
        }, delay);
      };

      ws.onerror = () => {
        setError("WebSocket connection error");
      };
    } catch {
      setError("Failed to connect");
    }
  }, []);

  // Connect on mount
  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  // Pause detection interval — sends "pause" messages to server
  useEffect(() => {
    pauseIntervalRef.current = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        const gap = Date.now() - lastSendTimeRef.current;
        if (gap >= 1000) {
          wsRef.current.send(JSON.stringify({ type: "pause" }));
        }
      }
    }, PAUSE_CHECK_INTERVAL_MS);

    return () => {
      if (pauseIntervalRef.current) clearInterval(pauseIntervalRef.current);
    };
  }, []);

  /**
   * Calculate velocity between current and previous hand landmarks.
   * Returns average Euclidean distance per landmark.
   */
  function computeVelocity(current: number[], previous: number[]): number {
    if (current.length !== previous.length || current.length < 63) return 0;
    const numLandmarks = Math.floor(current.length / 3);
    let totalDist = 0;
    for (let i = 0; i < numLandmarks; i++) {
      const dx = current[i * 3] - previous[i * 3];
      const dy = current[i * 3 + 1] - previous[i * 3 + 1];
      const dz = current[i * 3 + 2] - previous[i * 3 + 2];
      totalDist += Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    return totalDist / numLandmarks;
  }

  /**
   * Combine landmarks into 225-float vector for word mode.
   */
  function combineForWord(
    leftHandFlat: number[] | null,
    poseLandmarksFlat: number[] | null,
    rightHandFlat: number[] | null,
  ): number[] {
    const result = new Array(225).fill(0);
    if (leftHandFlat && leftHandFlat.length === 63) {
      for (let i = 0; i < 63; i++) result[i] = leftHandFlat[i];
    }
    if (poseLandmarksFlat && poseLandmarksFlat.length === 99) {
      for (let i = 0; i < 99; i++) result[63 + i] = poseLandmarksFlat[i];
    }
    if (rightHandFlat && rightHandFlat.length === 63) {
      for (let i = 0; i < 63; i++) result[162 + i] = rightHandFlat[i];
    }
    return result;
  }

  const feedLandmarks = useCallback(
    (
      handLandmarksFlat: number[],
      handedness: string,
      poseLandmarksFlat: number[] | null,
      leftHandFlat: number[] | null,
      rightHandFlat: number[] | null,
    ) => {
      if (wsRef.current?.readyState !== WebSocket.OPEN) return;

      const prev = prevLandmarksRef.current;
      const velocity = prev ? computeVelocity(handLandmarksFlat, prev) : 0;
      prevLandmarksRef.current = handLandmarksFlat;

      const isStatic = velocity < VELOCITY_THRESHOLD;

      if (isStatic) {
        staticFrameCountRef.current++;
        motionFrameCountRef.current = 0;

        // If we were collecting word frames, abandon (sign ended prematurely)
        if (subModeRef.current === "word-collecting") {
          wordFramesRef.current = [];
          setWordFrameCount(0);
          setSubModeSync("idle");
        }

        // After enough static frames, send for fingerspelling
        if (staticFrameCountRef.current >= STATIC_FRAMES_FOR_FINGERSPELLING) {
          setSubModeSync("fingerspelling");
          lastSendTimeRef.current = Date.now();
          wsRef.current.send(
            JSON.stringify({
              type: "landmarks",
              landmarks: handLandmarksFlat,
              handedness,
              timestamp: new Date().toISOString(),
            }),
          );
        }
      } else {
        // Motion detected
        motionFrameCountRef.current++;
        staticFrameCountRef.current = 0;

        if (motionFrameCountRef.current >= MOTION_FRAMES_FOR_WORD) {
          setSubModeSync("word-collecting");

          // Collect frame for word recognition
          const combined = combineForWord(leftHandFlat, poseLandmarksFlat, rightHandFlat);
          wordFramesRef.current.push(combined);
          const count = wordFramesRef.current.length;
          setWordFrameCount(count);

          if (count >= RAW_FRAME_COUNT) {
            // Average groups of 3 into 10 mean frames
            const meanFrames: number[][] = [];
            for (let i = 0; i < TARGET_FRAMES; i++) {
              const start = i * RAW_FRAMES_PER_MEAN;
              const group = wordFramesRef.current.slice(start, start + RAW_FRAMES_PER_MEAN);
              const mean = new Array(225).fill(0);
              for (const frame of group) {
                for (let j = 0; j < 225; j++) {
                  mean[j] += frame[j] / RAW_FRAMES_PER_MEAN;
                }
              }
              meanFrames.push(mean);
            }

            lastSendTimeRef.current = Date.now();
            wsRef.current.send(
              JSON.stringify({
                type: "sequence",
                frames: meanFrames,
                timestamp: new Date().toISOString(),
              }),
            );

            // Reset word collection
            wordFramesRef.current = [];
            setWordFrameCount(0);
            setSubModeSync("idle");
            motionFrameCountRef.current = 0;
          }
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- subMode read via ref to avoid stale closure
    [],
  );

  const clearTranscript = useCallback(() => {
    setTranscript([]);
  }, []);

  // Derive full transcript text
  const transcriptText = transcript.map((item) => item.text).join("");

  return {
    isConnected,
    transcript,
    subMode,
    wordFrameCount,
    wordFrameTotal: RAW_FRAME_COUNT,
    error,
    feedLandmarks,
    clearTranscript,
    transcriptText,
  };
}
