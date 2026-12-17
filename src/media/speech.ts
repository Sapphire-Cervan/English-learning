import type { Meta } from "../domain/types";

export type SpeechRate = Meta["speechRate"];

let cachedVoices: SpeechSynthesisVoice[] = [];
let primed = false;

export function primeVoices(): void {
  if (primed || typeof window === "undefined" || !window.speechSynthesis) return;
  primed = true;
  const pull = () => {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length) cachedVoices = voices;
  };
  pull();
  window.speechSynthesis.addEventListener("voiceschanged", pull);
}

export function pickEnglishVoice(voices: SpeechSynthesisVoice[]): {
  voice?: SpeechSynthesisVoice;
  british: boolean | null;
} {
  if (voices.length === 0) return { british: null };
  const british =
    voices.find((voice) => voice.lang.toLowerCase().replace("_", "-").startsWith("en-gb")) ??
    voices.find((voice) => /daniel|english \(uk\)|english united kingdom|uk english/i.test(voice.name));
  if (british) return { voice: british, british: true };
  return {
    voice: voices.find((voice) => voice.lang.toLowerCase().startsWith("en")),
    british: false,
  };
}

export function stopSpeech(): void {
  window.speechSynthesis?.cancel();
}

/** Speak without awaiting anything first, so iOS still treats it as a tap. */
export function speak(text: string, rate: SpeechRate): Promise<{ british: boolean | null }> {
  const synth = window.speechSynthesis;
  if (!synth) return Promise.reject(new Error("no-speech"));
  const voices = cachedVoices.length ? cachedVoices : synth.getVoices();
  if (voices.length) cachedVoices = voices;
  const picked = pickEnglishVoice(voices);
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-GB";
  if (picked.voice) utterance.voice = picked.voice;
  utterance.rate = rate === "slow" ? 0.78 : 0.95;
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (ok) resolve({ british: picked.british });
      else reject(new Error("speech-error"));
    };
    utterance.onend = () => finish(true);
    utterance.onerror = () => finish(false);
    synth.speak(utterance);
    window.setTimeout(() => finish(true), Math.min(16000, 1400 + text.length * 190));
  });
}

export function playBlob(blob: Blob): Promise<void> {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  audio.preload = "auto";
  return new Promise((resolve, reject) => {
    const done = (ok: boolean) => {
      URL.revokeObjectURL(url);
      if (ok) resolve();
      else reject(new Error("audio"));
    };
    audio.onended = () => done(true);
    audio.onerror = () => done(false);
    audio.play().catch(() => done(false));
  });
}

/** Reference first, then her recording. Unlocks audio inside the tap on iOS. */
export async function playReferenceThenMine(text: string, rate: SpeechRate, blob: Blob): Promise<void> {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  audio.preload = "auto";
  audio.volume = 0;
  try {
    await audio.play();
    audio.pause();
    audio.currentTime = 0;
  } catch {
    /* The second play() still runs after speech; iOS may allow it if this one started in the tap. */
  }
  audio.volume = 1;
  try {
    await speak(text, rate);
    await audio.play();
    await new Promise<void>((resolve, reject) => {
      audio.onended = () => resolve();
      audio.onerror = () => reject(new Error("audio"));
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
