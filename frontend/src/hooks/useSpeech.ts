"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface UseSpeechReturn {
  /** Speak the given text, cancelling any current speech. */
  speak: (text: string) => void;
  /** Stop any current speech. */
  stop: () => void;
  /** Whether speech is currently playing. */
  isSpeaking: boolean;
  /** Available voices from the browser. */
  voices: SpeechSynthesisVoice[];
  /** Currently selected voice (null = browser default). */
  selectedVoice: SpeechSynthesisVoice | null;
  /** Select a voice by reference. */
  setVoice: (voice: SpeechSynthesisVoice | null) => void;
  /** Current speech rate. */
  rate: number;
  /** Set the speech rate (0.1–10). */
  setRate: (rate: number) => void;
  /** Whether Web Speech API is supported in this browser. */
  supported: boolean;
}

export function useSpeech(): UseSpeechReturn {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] =
    useState<SpeechSynthesisVoice | null>(null);
  const [rate, setRate] = useState(1.0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const supported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  // Keep a ref to the current utterance so we can track its events
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Load voices on mount. Voices may load asynchronously in some browsers.
  useEffect(() => {
    if (!supported) return;

    function loadVoices() {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) {
        setVoices(available);
      }
    }

    // Try immediately (Chrome may already have voices)
    loadVoices();

    // Also listen for async voice loading (required in some browsers)
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);

    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, [supported]);

  const speak = useCallback(
    (text: string) => {
      if (!supported || !text.trim()) return;

      // Cancel any current speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }
      utterance.rate = rate;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [supported, selectedVoice, rate],
  );

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [supported]);

  const setVoice = useCallback(
    (voice: SpeechSynthesisVoice | null) => {
      setSelectedVoice(voice);
    },
    [],
  );

  return {
    speak,
    stop,
    isSpeaking,
    voices,
    selectedVoice,
    setVoice,
    rate,
    setRate,
    supported,
  };
}
