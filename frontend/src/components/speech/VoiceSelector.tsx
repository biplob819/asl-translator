"use client";

interface VoiceSelectorProps {
  voices: SpeechSynthesisVoice[];
  selectedVoice: SpeechSynthesisVoice | null;
  onSelect: (voice: SpeechSynthesisVoice | null) => void;
}

/**
 * Dropdown to pick a TTS voice. Filters to English voices for ASL context.
 */
export function VoiceSelector({
  voices,
  selectedVoice,
  onSelect,
}: VoiceSelectorProps) {
  const englishVoices = voices.filter((v) => v.lang.startsWith("en"));
  const displayVoices = englishVoices.length > 0 ? englishVoices : voices;

  return (
    <select
      value={selectedVoice?.name ?? ""}
      aria-label="Select TTS voice"
      onChange={(e) => {
        const voice = voices.find((v) => v.name === e.target.value) ?? null;
        onSelect(voice);
      }}
      className="rounded-md border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none transition-colors focus:border-accent focus:ring-1 focus:ring-accent/10"
    >
      <option value="">System default</option>
      {displayVoices.map((v) => (
        <option key={v.name} value={v.name}>
          {v.name} ({v.lang})
        </option>
      ))}
    </select>
  );
}
