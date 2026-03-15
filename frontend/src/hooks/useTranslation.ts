"use client";

import { useCallback, useRef, useState } from "react";
import { translateText } from "@/lib/api";

interface UseTranslationReturn {
  /** Translate text and speak it in the target language. */
  translateAndSpeak: (text: string, targetLang: string, rate?: number) => void;
  /** Last translated text. */
  translatedText: string | null;
  /** Whether a translation is in progress. */
  isTranslating: boolean;
  /** Whether speech is playing. */
  isSpeaking: boolean;
  /** Stop any current speech. */
  stop: () => void;
}

/** BCP-47 language tags for voice filtering. */
const LANG_BCP47: Record<string, string> = {
  en: "en",
  es: "es",
  hi: "hi",
  fr: "fr",
  de: "de",
};

/**
 * Hook for translating text and speaking it in a different language.
 * Uses the backend translation API + Web Speech API with language-filtered voices.
 */
export function useTranslation(): UseTranslationReturn {
  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const translateAndSpeak = useCallback(
    async (text: string, targetLang: string, rate: number = 1.0) => {
      if (!text.trim()) return;

      // If target is English, just speak directly
      if (targetLang === "en") {
        speakInLanguage(text, "en", rate);
        return;
      }

      setIsTranslating(true);
      try {
        const result = await translateText(text, targetLang);
        setTranslatedText(result.translated);
        speakInLanguage(result.translated, targetLang, rate);
      } catch {
        // Fallback: speak original text in English
        speakInLanguage(text, "en", rate);
      } finally {
        setIsTranslating(false);
      }
    },
    [],
  );

  function speakInLanguage(text: string, lang: string, rate: number) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;

    // Find a voice matching the target language
    const bcp47 = LANG_BCP47[lang] ?? "en";
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find((v) => v.lang.startsWith(bcp47));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }
    utterance.lang = bcp47;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }

  return {
    translateAndSpeak,
    translatedText,
    isTranslating,
    isSpeaking,
    stop,
  };
}
