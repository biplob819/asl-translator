"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { useMediaPipe } from "@/hooks/useMediaPipe";
import { usePoseLandmarks } from "@/hooks/usePoseLandmarks";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useSettings } from "@/hooks/useSettings";
import { useTextBuffer } from "@/hooks/useTextBuffer";
import { useSpeech } from "@/hooks/useSpeech";
import { useFrameCollector } from "@/hooks/useFrameCollector";
import { WebcamFeed } from "@/components/camera/WebcamFeed";
import { LandmarkOverlay } from "@/components/camera/LandmarkOverlay";
import { HandPlacementGuide } from "@/components/camera/HandPlacementGuide";
import { LightingWarning } from "@/components/camera/LightingWarning";
import { useLightingDetection } from "@/hooks/useLightingDetection";
import { RecognisedText } from "@/components/recognition/RecognisedText";
import { ConfidenceMeter } from "@/components/recognition/ConfidenceMeter";
import { ProgressRing } from "@/components/recognition/ProgressRing";
import { TextBuffer } from "@/components/recognition/TextBuffer";
import { ModeToggle, type RecognitionMode } from "@/components/recognition/ModeToggle";
import { RecordingIndicator } from "@/components/recognition/RecordingIndicator";
import { StatusBar } from "@/components/layout/StatusBar";
import { SpeakButton } from "@/components/speech/SpeakButton";
import { VoiceSelector } from "@/components/speech/VoiceSelector";
import { SavePhraseButton } from "@/components/history/SavePhraseButton";
import { WelcomeOverlay } from "@/components/onboarding/WelcomeOverlay";
import { combineHolisticLandmarks } from "@/lib/landmarks";

export default function PracticePage() {
  const webcamRef = useRef<Webcam>(null);
  const animFrameRef = useRef<number>(0);
  const lastSentRef = useRef<number>(0);
  const skipCountRef = useRef<number>(0);

  const [mode, setMode] = useState<RecognitionMode>("fingerspelling");

  const { settings } = useSettings();
  const { isLoaded, error: mpError, hands, handDetected, detectFromVideo } =
    useMediaPipe();
  const { isLoaded: poseLoaded, error: poseError, pose, detectFromVideo: detectPose } =
    usePoseLandmarks();

  // Connect to the appropriate WebSocket based on mode
  const fingerspellingWs = useWebSocket("/ws/predict");
  const wordWs = useWebSocket("/ws/predict-word");
  const activeWs = mode === "fingerspelling" ? fingerspellingWs : wordWs;

  const speech = useSpeech();
  const frameCollector = useFrameCollector();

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

  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  const { isLowLight } = useLightingDetection(videoElementRef);

  const handleVideoReady = useCallback((video: HTMLVideoElement) => {
    setVideoReady(true);
    videoElementRef.current = video;
    setVideoDimensions({
      width: video.videoWidth || 1280,
      height: video.videoHeight || 720,
    });
  }, []);

  // Reset frame collector when switching modes
  useEffect(() => {
    frameCollector.reset();
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Detection loop via requestAnimationFrame with frame skipping
  useEffect(() => {
    if (!isLoaded || !videoReady) return;

    let running = true;
    const FRAME_BUDGET_MS = 33; // ~30 FPS target

    function detect() {
      if (!running) return;

      // Skip frames when behind schedule
      if (skipCountRef.current > 0) {
        skipCountRef.current--;
        animFrameRef.current = requestAnimationFrame(detect);
        return;
      }

      const video = webcamRef.current?.video;
      if (video && video.readyState >= 2) {
        const start = performance.now();
        detectFromVideo(video);
        if (mode === "word" && poseLoaded) {
          detectPose(video);
        }
        const elapsed = performance.now() - start;

        // If detection took longer than budget, skip next 1-2 frames
        if (elapsed > FRAME_BUDGET_MS * 2) {
          skipCountRef.current = 2;
        } else if (elapsed > FRAME_BUDGET_MS) {
          skipCountRef.current = 1;
        }
      }
      animFrameRef.current = requestAnimationFrame(detect);
    }

    detect();

    return () => {
      running = false;
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [isLoaded, poseLoaded, videoReady, detectFromVideo, detectPose, mode]);

  // Send landmarks at configured FPS throttle (fingerspelling mode)
  const sendIntervalMs = 1000 / settings.sendFps;

  useEffect(() => {
    if (mode !== "fingerspelling") return;
    if (!handDetected || !fingerspellingWs.isConnected || hands.length === 0) return;

    const now = performance.now();
    if (now - lastSentRef.current < sendIntervalMs) return;
    lastSentRef.current = now;

    const primary = hands[0];
    fingerspellingWs.sendLandmarks(primary.worldLandmarksFlat, primary.handedness);
  }, [hands, handDetected, fingerspellingWs, sendIntervalMs, mode]);

  // Collect frames for word mode
  useEffect(() => {
    if (mode !== "word") return;
    if (!handDetected || hands.length === 0) return;

    const now = performance.now();
    if (now - lastSentRef.current < sendIntervalMs) return;
    lastSentRef.current = now;

    // Combine hand + pose landmarks into 225-float vector
    const leftHand = hands.find((h) => h.handedness === "Left");
    const rightHand = hands.find((h) => h.handedness === "Right");

    const combined = combineHolisticLandmarks(
      leftHand?.worldLandmarksFlat ?? null,
      pose?.worldLandmarksFlat ?? null,
      rightHand?.worldLandmarksFlat ?? null,
    );

    const meanFrames = frameCollector.addFrame(combined);
    if (meanFrames && wordWs.isConnected) {
      wordWs.sendSequence(meanFrames);
    }
  }, [hands, handDetected, pose, mode, sendIntervalMs, frameCollector, wordWs]);

  // Feed predictions into text buffer (fingerspelling mode only)
  useEffect(() => {
    if (mode === "fingerspelling" && fingerspellingWs.prediction) {
      textBuffer.onPrediction(
        fingerspellingWs.prediction.sign,
        fingerspellingWs.prediction.confidence,
      );
    }
  }, [fingerspellingWs.prediction]); // eslint-disable-line react-hooks/exhaustive-deps

  // Word mode: auto-speak on prediction
  useEffect(() => {
    if (mode === "word" && wordWs.prediction) {
      const { sign, confidence } = wordWs.prediction;
      if (confidence >= settings.confidenceThreshold && settings.ttsEnabled) {
        speech.speak(sign);
      }
    }
  }, [wordWs.prediction]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey && e.key === "Enter") {
        e.preventDefault();
        const text = mode === "fingerspelling" ? textBuffer.buffer : (activeWs.prediction?.sign ?? "");
        if (text.trim() && settings.ttsEnabled) {
          speech.speak(text);
        }
      }
      if (e.ctrlKey && e.key === "Backspace") {
        e.preventDefault();
        if (mode === "fingerspelling") {
          textBuffer.clearAll();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mode, textBuffer, activeWs.prediction, settings.ttsEnabled, speech]);

  const primaryHand = hands[0] ?? null;
  const isLoading = !isLoaded || (mode === "word" && !poseLoaded);
  const loadingError = mpError || poseError;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <WelcomeOverlay
        cameraReady={videoReady}
        currentSign={activeWs.prediction?.sign ?? null}
      />

      {/* Header */}
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <a href="/" className="text-sm font-semibold text-text-primary">
          ASL Translator
        </a>
        <div className="flex items-center gap-3">
          <ModeToggle mode={mode} onModeChange={setMode} />
          <a
            href="/history"
            className="rounded-md px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-accent-subtle hover:text-text-primary"
          >
            History
          </a>
          <a
            href="/settings"
            className="rounded-md px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-accent-subtle hover:text-text-primary"
          >
            Settings
          </a>
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              activeWs.isConnected ? "bg-success" : "bg-error"
            }`}
          />
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 p-6">
        {/* Status bar */}
        <StatusBar
          modelStatus={loadingError ? "error" : isLoading ? "loading" : "ready"}
          modelLabel={
            loadingError
              ? `Error: ${loadingError}`
              : isLoading
                ? "Loading models\u2026"
                : mode === "word"
                  ? "Hand + Pose ready"
                  : "MediaPipe ready"
          }
          isConnected={activeWs.isConnected}
          wsError={activeWs.error}
        />

        {/* Error states */}
        {loadingError && (
          <div className="rounded-lg border border-error/30 bg-error-subtle px-4 py-3" role="alert" aria-live="assertive">
            <p className="text-sm font-medium text-error">Recognition model failed to load</p>
            <p className="mt-1 text-xs text-error/70">{loadingError}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-2 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
            >
              Retry
            </button>
          </div>
        )}

        {!activeWs.isConnected && !loadingError && (
          <div className="rounded-lg border border-warning/30 bg-warning-subtle px-4 py-3" role="alert" aria-live="assertive">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-warning" />
              <span className="text-sm font-medium text-warning">Connection lost — reconnecting...</span>
            </div>
          </div>
        )}

        {/* Video + overlay container */}
        <div className="relative overflow-hidden rounded-lg border border-border">
          <LightingWarning isLowLight={isLowLight} />
          <WebcamFeed ref={webcamRef} onVideoReady={handleVideoReady} />
          {handDetected && settings.showLandmarks && (
            <LandmarkOverlay
              handsLandmarks={hands.map((h) => h.landmarks)}
              videoWidth={videoDimensions.width}
              videoHeight={videoDimensions.height}
            />
          )}
          <HandPlacementGuide handDetected={handDetected} />
        </div>

        {/* Recording indicator (word mode) */}
        {mode === "word" && (
          <RecordingIndicator
            isRecording={frameCollector.isRecording}
            progress={frameCollector.progress}
            frameCount={frameCollector.frameCount}
            totalFrames={frameCollector.totalFrames}
          />
        )}

        {/* Current prediction + hold progress */}
        <div className="flex items-center gap-6">
          <div className="flex-1">
            <RecognisedText
              sign={activeWs.prediction?.sign ?? null}
              confidence={activeWs.prediction?.confidence ?? null}
              confidenceThreshold={settings.confidenceThreshold}
            />
          </div>
          {mode === "fingerspelling" && (
            <ProgressRing
              progress={textBuffer.progress}
              sign={textBuffer.currentHold}
            />
          )}
        </div>

        {/* Confidence meter */}
        {settings.showConfidence && (
          <ConfidenceMeter
            confidence={activeWs.prediction?.confidence ?? null}
            threshold={settings.confidenceThreshold}
            inferenceMs={activeWs.prediction?.inference_ms ?? null}
          />
        )}

        {/* Accumulated text buffer (fingerspelling mode) */}
        {mode === "fingerspelling" && (
          <TextBuffer text={textBuffer.buffer} onClear={textBuffer.clearAll} />
        )}

        {/* Speech controls */}
        <div className="flex items-center gap-3">
          <SpeakButton
            text={mode === "fingerspelling" ? textBuffer.buffer : (activeWs.prediction?.sign ?? "")}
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
          <SavePhraseButton
            text={mode === "fingerspelling" ? textBuffer.buffer : (activeWs.prediction?.sign ?? "")}
            mode={mode}
            confidence={activeWs.prediction?.confidence ?? 0}
            signsCount={mode === "fingerspelling" ? textBuffer.buffer.replace(/\s/g, "").length : 1}
          />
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
                  mode,
                  handedness: primaryHand.handedness,
                  landmarkCount: primaryHand.landmarks.length,
                  worldLandmarks: primaryHand.worldLandmarksFlat.map((v) =>
                    Number(v.toFixed(6)),
                  ),
                  prediction: activeWs.prediction ?? "none",
                  buffer: mode === "fingerspelling" ? textBuffer.buffer : undefined,
                  holdProgress: mode === "fingerspelling" ? textBuffer.progress : undefined,
                  frameProgress: mode === "word" ? `${frameCollector.frameCount}/${frameCollector.totalFrames}` : undefined,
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
