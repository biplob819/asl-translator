"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { useMediaPipe } from "@/hooks/useMediaPipe";
import { WebcamFeed } from "@/components/camera/WebcamFeed";
import { LandmarkOverlay } from "@/components/camera/LandmarkOverlay";

export default function PracticePage() {
  const webcamRef = useRef<Webcam>(null);
  const animFrameRef = useRef<number>(0);
  const { isLoaded, error, hands, handDetected, detectFromVideo } =
    useMediaPipe();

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

  const primaryHand = hands[0] ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border px-6 py-3">
        <a href="/" className="text-sm font-semibold text-text-primary">
          ASL Translator
        </a>
        <span className="rounded-full bg-accent-subtle px-3 py-1 text-xs font-medium text-text-primary">
          Fingerspelling
        </span>
      </header>

      {/* Main content */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 p-6">
        {/* Status bar */}
        <div className="flex items-center gap-2.5 text-sm">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              isLoaded ? "bg-success" : "bg-warning"
            }`}
          />
          <span className="text-text-secondary">
            {error
              ? `Error: ${error}`
              : isLoaded
                ? "MediaPipe ready"
                : "Loading MediaPipe model\u2026"}
          </span>
        </div>

        {/* Video + overlay container */}
        <div className="relative overflow-hidden rounded-lg border border-border">
          <WebcamFeed ref={webcamRef} onVideoReady={handleVideoReady} />
          {handDetected && (
            <LandmarkOverlay
              handsLandmarks={hands.map((h) => h.landmarks)}
              videoWidth={videoDimensions.width}
              videoHeight={videoDimensions.height}
            />
          )}
        </div>

        {/* Hand detection status */}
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
