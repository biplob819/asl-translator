"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { useMediaPipe } from "@/hooks/useMediaPipe";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useSettings } from "@/hooks/useSettings";
import { useTextBuffer } from "@/hooks/useTextBuffer";
import { useSpeech } from "@/hooks/useSpeech";
import { WebcamFeed } from "@/components/camera/WebcamFeed";
import { LandmarkOverlay } from "@/components/camera/LandmarkOverlay";
import { RecognisedText } from "@/components/recognition/RecognisedText";
import { ConfidenceMeter } from "@/components/recognition/ConfidenceMeter";
import { ProgressRing } from "@/components/recognition/ProgressRing";
import { TextBuffer } from "@/components/recognition/TextBuffer";
import { SpeakButton } from "@/components/speech/SpeakButton";
import { VoiceSelector } from "@/components/speech/VoiceSelector";

export default function PracticePage() {
  const webcamRef = useRef<Webcam>(null);
  const animFrameRef = useRef<number>(0);
  const lastSentRef = useRef<number>(0);

  const { settings } = useSettings();
  const { isLoaded, error: mpError, hands, handDetected, detectFromVideo } =
    useMediaPipe();
  const { isConnected, prediction, error: wsError, sendLandmarks } =
    useWebSocket("/ws/predict");
  const speech = useSpeech();

  // Extract last word from buffer for auto-speak
  const bufferRef = useRef("");
  const onSpaceCommitted = useCallback(() => {
    const words = bufferRef.current.trim().split(/\s+/);
    const lastWord = words[words.length - 1];
    if (lastWord && settings.ttsEnabled) {
      speech.speak(lastWord);
    }
  }, [settings.ttsEnabled, speech]);

  const textBuffer = useTextBuffer({
    holdFrames: settings.holdFrames,
    confidenceThreshold: settings.confidenceThreshold,
    onSpaceCommitted,
  });

  // Keep bufferRef in sync for auto-speak
  useEffect(() => {
    bufferRef.current = textBuffer.buffer;
  }, [textBuffer.buffer]);

  const [videoReady, setVideoReady] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [videoDimensions, setVideoDimensions] = useState({
    width: 1280,
    height: 720,
  });

  const handleVideoReady = useCallback((video: HTMLVideoElement) => {
    setVideoReady(true);
    setVideoDimensions({
      width: video.videoWidth || 1280,
      height: video.videoHeight || 720,
    });
  }, []);

  // Detection loop via requestAnimationFrame
  useEffect(() => {
    if (!isLoaded || !videoReady) return;

    let running = true;

    function detect() {
      if (!running) return;
      const video = webcamRef.current?.video;
      if (video && video.readyState >= 2) {
        detectFromVideo(video);
      }
      animFrameRef.current = requestAnimationFrame(detect);
    }

    detect();

    return () => {
      running = false;
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [isLoaded, videoReady, detectFromVideo]);

  // Send landmarks at configured FPS throttle
  const sendIntervalMs = 1000 / settings.sendFps;

  useEffect(() => {
    if (!handDetected || !isConnected || hands.length === 0) return;

    const now = performance.now();
    if (now - lastSentRef.current < sendIntervalMs) return;
    lastSentRef.current = now;

    const primary = hands[0];
    sendLandmarks(primary.worldLandmarksFlat, primary.handedness);
  }, [hands, handDetected, isConnected, sendLandmarks, sendIntervalMs]);

  // Feed predictions into text buffer
  useEffect(() => {
    if (prediction) {
      textBuffer.onPrediction(prediction.sign, prediction.confidence);
    }
  }, [prediction]); // eslint-disable-line react-hooks/exhaustive-deps

  const primaryHand = hands[0] ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <a href="/" className="text-sm font-semibold text-text-primary">
          ASL Translator
        </a>
        <div className="flex items-center gap-3">
          <a
            href="/settings"
            className="rounded-md px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-accent-subtle hover:text-text-primary"
          >
            Settings
          </a>
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              isConnected ? "bg-success" : "bg-error"
            }`}
          />
          <span className="rounded-full bg-accent-subtle px-3 py-1 text-xs font-medium text-text-primary">
            Fingerspelling
          </span>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 p-6">
        {/* Status bar */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                isLoaded ? "bg-success" : "bg-warning"
              }`}
            />
            <span className="text-text-secondary">
              {mpError
                ? `MediaPipe: ${mpError}`
                : isLoaded
                  ? "MediaPipe ready"
                  : "Loading MediaPipe\u2026"}
            </span>
          </div>
          {wsError && (
            <span className="text-xs text-error">{wsError}</span>
          )}
        </div>

        {/* Video + overlay container */}
        <div className="relative overflow-hidden rounded-lg border border-border">
          <WebcamFeed ref={webcamRef} onVideoReady={handleVideoReady} />
          {handDetected && settings.showLandmarks && (
            <LandmarkOverlay
              handsLandmarks={hands.map((h) => h.landmarks)}
              videoWidth={videoDimensions.width}
              videoHeight={videoDimensions.height}
            />
          )}
        </div>

        {/* Current prediction + hold progress */}
        <div className="flex items-center gap-6">
          <div className="flex-1">
            <RecognisedText
              sign={prediction?.sign ?? null}
              confidence={prediction?.confidence ?? null}
              confidenceThreshold={settings.confidenceThreshold}
            />
          </div>
          <ProgressRing
            progress={textBuffer.progress}
            sign={textBuffer.currentHold}
          />
        </div>

        {/* Confidence meter */}
        {settings.showConfidence && (
          <ConfidenceMeter
            confidence={prediction?.confidence ?? null}
            threshold={settings.confidenceThreshold}
            inferenceMs={prediction?.inference_ms ?? null}
          />
        )}

        {/* Accumulated text buffer */}
        <TextBuffer text={textBuffer.buffer} onClear={textBuffer.clearAll} />

        {/* Speech controls */}
        <div className="flex items-center gap-3">
          <SpeakButton
            text={textBuffer.buffer}
            onSpeak={speech.speak}
            onStop={speech.stop}
            isSpeaking={speech.isSpeaking}
            disabled={!settings.ttsEnabled}
          />
          {settings.ttsEnabled && (
            <VoiceSelector
              voices={speech.voices}
              selectedVoice={speech.selectedVoice}
              onSelect={speech.setVoice}
            />
          )}
        </div>

        {/* Hand detection status + controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {handDetected ? (
              <>
                <span className="inline-block h-2 w-2 rounded-full bg-success" />
                <span className="text-sm text-success">
                  Hand detected ({primaryHand?.handedness})
                </span>
              </>
            ) : isLoaded ? (
              <>
                <span className="inline-block h-2 w-2 rounded-full bg-text-muted" />
                <span className="text-sm text-text-secondary">
                  No hand detected
                </span>
              </>
            ) : null}
          </div>

          <button
            onClick={() => setShowJson((prev) => !prev)}
            className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
          >
            {showJson ? "Hide" : "Show"} Raw Data
          </button>
        </div>

        {/* Raw JSON panel */}
        {showJson && primaryHand && (
          <div className="max-h-48 overflow-auto rounded-lg border border-border bg-surface-alt p-4">
            <pre className="font-mono text-xs text-text-secondary">
              {JSON.stringify(
                {
                  handedness: primaryHand.handedness,
                  landmarkCount: primaryHand.landmarks.length,
                  worldLandmarks: primaryHand.worldLandmarksFlat.map((v) =>
                    Number(v.toFixed(6)),
                  ),
                  prediction: prediction ?? "none",
                  buffer: textBuffer.buffer,
                  holdProgress: textBuffer.progress,
                },
                null,
                2,
              )}
            </pre>
          </div>
        )}
      </main>
    </div>
  );
}
