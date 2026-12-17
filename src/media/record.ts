import { normalizeRecordedMime, pickAudioMime } from "./mime";

export interface Take {
  blob: Blob;
  mime: string;
}

export function micErrorMessage(error: unknown): string {
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return "錄音需要 HTTPS。請用 Safari 打開這個網站的安全連線。";
  }
  if (typeof MediaRecorder === "undefined") {
    return "這支瀏覽器不能錄音。請用 iPhone 的 Safari 打開。";
  }
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "沒有麥克風權限。請點允許。如果之前選了不允許，到 iPhone「設定」→ Safari → 麥克風，或「設定」→ 每日英文，打開麥克風後再試。";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "沒有找到麥克風。";
  }
  return "錄音沒有成功。可以再試一次，或改用打字。";
}

export function startRecording(maxSeconds: number): Promise<{
  stop: () => void;
  done: Promise<Take>;
  mime: string;
}> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    return Promise.reject(new Error("unsupported"));
  }
  return navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
    const mime = pickAudioMime((type) => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    let settled = false;
    let resolveTake: (take: Take) => void = () => undefined;
    let rejectTake: (error: Error) => void = () => undefined;
    const done = new Promise<Take>((resolve, reject) => {
      resolveTake = resolve;
      rejectTake = reject;
    });
    const finish = () => {
      if (settled) return;
      settled = true;
      stream.getTracks().forEach((track) => track.stop());
      const recordedMime = normalizeRecordedMime(recorder.mimeType, navigator.userAgent);
      const blob = new Blob(chunks, { type: recordedMime });
      if (blob.size === 0) rejectTake(new Error("empty"));
      else resolveTake({ blob, mime: recordedMime });
    };
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onerror = () => {
      if (settled) return;
      settled = true;
      stream.getTracks().forEach((track) => track.stop());
      rejectTake(new Error("recorder"));
    };
    recorder.onstop = finish;
    recorder.start();
    const timer = window.setTimeout(() => {
      if (recorder.state === "recording") recorder.stop();
    }, maxSeconds * 1000);
    return {
      mime: mime ?? recorder.mimeType,
      done,
      stop: () => {
        window.clearTimeout(timer);
        if (recorder.state === "recording") recorder.stop();
        else finish();
      },
    };
  });
}
