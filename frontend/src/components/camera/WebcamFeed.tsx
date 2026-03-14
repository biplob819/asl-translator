"use client";

import { forwardRef, useCallback, useState } from "react";
import Webcam from "react-webcam";
import { CameraPermissionError } from "./CameraPermissionError";

interface WebcamFeedProps {
  /** Called with the underlying video element once the webcam is ready. */
  onVideoReady?: (video: HTMLVideoElement) => void;
}

/**
 * Live webcam feed with 16:9 aspect ratio.
 * Handles camera permission request and denial gracefully.
 */
export const WebcamFeed = forwardRef<Webcam, WebcamFeedProps>(
  function WebcamFeed({ onVideoReady }, ref) {
    const [permissionDenied, setPermissionDenied] = useState(false);

    const handleUserMedia = useCallback(() => {
      // Permission granted — nothing special to do
      setPermissionDenied(false);
    }, []);

    const handleUserMediaError = useCallback(() => {
      setPermissionDenied(true);
    }, []);

    const handleRetry = useCallback(() => {
      setPermissionDenied(false);
    }, []);

    if (permissionDenied) {
      return <CameraPermissionError onRetry={handleRetry} />;
    }

    return (
      <Webcam
        ref={ref}
        audio={false}
        videoConstraints={{
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        }}
        onUserMedia={(stream) => {
          handleUserMedia();
          // Notify parent of the video element
          if (ref && "current" in ref && ref.current?.video) {
            onVideoReady?.(ref.current.video);
          }
        }}
        onUserMediaError={handleUserMediaError}
        className="w-full rounded-lg"
        style={{ aspectRatio: "16 / 9", objectFit: "cover" }}
        mirrored
      />
    );
  },
);
