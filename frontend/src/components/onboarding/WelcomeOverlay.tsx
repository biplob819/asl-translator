"use client";

import { useCallback, useEffect, useState } from "react";

const ONBOARDING_KEY = "asl-onboarding-complete";

interface WelcomeOverlayProps {
  cameraReady: boolean;
  currentSign: string | null;
}

const STEPS = [
  {
    title: "Welcome to ASL Translator",
    description:
      "Translate American Sign Language into text and speech in real-time. We need camera access to detect your hand movements — your video never leaves the browser.",
    cta: "Allow Camera",
  },
  {
    title: "Position Your Hand",
    description:
      "Hold your hand in the centre of the frame at chest height. A guide will appear to show the optimal position. Make sure you have good lighting.",
    cta: "Next",
  },
  {
    title: "Try It!",
    description:
      "Sign any letter with your hand — you should see it recognised below. When you're ready, click the button to start practising.",
    cta: "Got It!",
  },
];

export function WelcomeOverlay({
  cameraReady,
  currentSign,
}: WelcomeOverlayProps) {
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem(ONBOARDING_KEY)) {
      setVisible(true);
    }
  }, []);

  const handleNext = useCallback(() => {
    if (step < STEPS.length - 1) {
      setStep((s) => s + 1);
    } else {
      localStorage.setItem(ONBOARDING_KEY, "true");
      setVisible(false);
    }
  }, [step]);

  const handleSkip = useCallback(() => {
    localStorage.setItem(ONBOARDING_KEY, "true");
    setVisible(false);
  }, []);

  // Dismiss on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && visible) {
        handleSkip();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [visible, handleSkip]);

  // Auto-advance from step 0 to 1 when camera ready
  useEffect(() => {
    if (step === 0 && cameraReady && visible) {
      setStep(1);
    }
  }, [cameraReady, step, visible]);

  if (!visible) return null;

  const currentStep = STEPS[step];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div
        className="mx-4 flex w-full max-w-md flex-col gap-5 rounded-lg bg-background p-8"
        style={{ boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}
        role="dialog"
        aria-modal="true"
        aria-label="Welcome tutorial"
      >
        {/* Step indicator */}
        <div className="flex items-center gap-2">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full ${
                i <= step ? "bg-accent" : "bg-border"
              }`}
            />
          ))}
        </div>

        <h2 className="text-xl font-semibold text-text-primary">
          {currentStep.title}
        </h2>
        <p className="text-sm leading-relaxed text-text-secondary">
          {currentStep.description}
        </p>

        {/* Step 2: hand SVG preview */}
        {step === 1 && (
          <div className="flex justify-center py-2">
            <svg
              width="80"
              height="100"
              viewBox="0 0 160 200"
              fill="none"
              className="text-text-muted opacity-30"
            >
              <ellipse cx="80" cy="130" rx="45" ry="50" stroke="currentColor" strokeWidth="2" />
              <path d="M35 120 Q15 100 25 70 Q30 55 40 60 Q50 65 45 85 L42 110" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M55 82 L50 30 Q50 15 58 15 Q66 15 66 30 L63 82" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M68 80 L66 22 Q66 5 75 5 Q84 5 84 22 L82 80" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M88 82 L90 28 Q90 12 98 12 Q106 12 105 28 L100 82" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M105 90 L110 42 Q110 28 117 30 Q124 32 122 46 L115 90" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M45 175 Q80 190 115 175" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        )}

        {/* Step 3: show current recognised sign */}
        {step === 2 && currentSign && (
          <div className="flex items-center justify-center rounded-lg border border-success/30 bg-success-subtle py-4">
            <span className="font-mono text-3xl font-semibold text-success">
              {currentSign}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <button
            onClick={handleSkip}
            className="text-sm text-text-muted transition-colors hover:text-text-secondary"
          >
            Skip
          </button>
          <button
            onClick={handleNext}
            className="rounded-md bg-accent px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            {currentStep.cta}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Reset onboarding flag (called from Settings). */
export function resetOnboarding(): void {
  localStorage.removeItem(ONBOARDING_KEY);
}
