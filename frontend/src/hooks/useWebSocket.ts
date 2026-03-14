"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Prediction {
  type: "prediction";
  sign: string;
  confidence: number;
  mode: string;
  inference_ms: number;
}

interface WSError {
  type: "error";
  message: string;
}

type ServerMessage = Prediction | WSError;

interface UseWebSocketReturn {
  isConnected: boolean;
  prediction: Prediction | null;
  error: string | null;
  sendLandmarks: (landmarks: number[], handedness: string) => void;
  sendSequence: (frames: number[][]) => void;
}

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";
const MAX_RECONNECT_DELAY = 16000;

export function useWebSocket(endpoint: string = "/ws/predict"): UseWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectDelayRef = useRef(2000);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isConnected, setIsConnected] = useState(false);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [error, setError] = useState<string | null>(null);

  const connect = useCallback(() => {
    const url = `${WS_URL}${endpoint}`;

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        setError(null);
        reconnectDelayRef.current = 2000; // Reset backoff
      };

      ws.onmessage = (event) => {
        try {
          const msg: ServerMessage = JSON.parse(event.data);
          if (msg.type === "prediction") {
            setPrediction(msg);
            setError(null);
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

        // Exponential backoff reconnect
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
  }, [endpoint]);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const sendLandmarks = useCallback((landmarks: number[], handedness: string) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return;

    wsRef.current.send(
      JSON.stringify({
        type: "landmarks",
        landmarks,
        handedness,
        timestamp: new Date().toISOString(),
      })
    );
  }, []);

  const sendSequence = useCallback((frames: number[][]) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return;

    wsRef.current.send(
      JSON.stringify({
        type: "sequence",
        frames,
        timestamp: new Date().toISOString(),
      })
    );
  }, []);

  return { isConnected, prediction, error, sendLandmarks, sendSequence };
}
