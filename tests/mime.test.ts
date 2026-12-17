import { describe, expect, it } from "vitest";
import { normalizeRecordedMime, pickAudioMime } from "../src/media/mime";

describe("recording formats", () => {
  it("prefers the mp4 and aac types iOS Safari produces", () => {
    expect(pickAudioMime((type) => type === "audio/mp4")).toBe("audio/mp4");
    expect(pickAudioMime((type) => type === "audio/aac")).toBe("audio/aac");
    expect(pickAudioMime(() => false)).toBeUndefined();
  });

  it("treats an empty iOS mime as mp4", () => {
    expect(normalizeRecordedMime("", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)")).toBe("audio/mp4");
    expect(normalizeRecordedMime("audio/webm", "Chrome")).toBe("audio/webm");
  });
});