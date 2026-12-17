/** Prefer the formats iOS Safari actually records (mp4/aac) before webm. */
export const AUDIO_MIME_CANDIDATES = [
  "audio/mp4",
  "audio/mp4;codecs=mp4a.40.2",
  "audio/aac",
  "audio/webm;codecs=opus",
  "audio/webm",
] as const;

export function pickAudioMime(isSupported: (mime: string) => boolean): string | undefined {
  return AUDIO_MIME_CANDIDATES.find((mime) => isSupported(mime));
}

export function normalizeRecordedMime(mime: string, userAgent = ""): string {
  const cleaned = mime.trim();
  if (cleaned) return cleaned;
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "audio/mp4";
  return "audio/webm";
}
