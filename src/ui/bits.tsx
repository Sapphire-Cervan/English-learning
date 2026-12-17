import { useEffect, useRef, useState } from "react";
import type { Session } from "../domain/types";
import { loadRecording, saveRecording } from "../storage/db";
import { playBlob, playReferenceThenMine, speak, stopSpeech, type SpeechRate } from "../media/speech";
import { micErrorMessage, startRecording } from "../media/record";

export function Steps({ session }: { session: Session }) {
  const review = session.reviewIds.length === 0 ? "skip" : session.phase === "review" ? "now" : "done";
  const learn = session.phase === "learn" ? "now" : session.phase === "review" ? "todo" : "done";
  const output = session.phase === "output" || session.phase === "done" ? (session.phase === "output" ? "now" : "done") : "todo";
  const items = [
    ["複習", review],
    ["新內容", learn],
    ["輸出", output],
  ] as const;
  return (
    <ol className="steps">
      {items.map(([label, state]) => (
        <li key={label} className={state}>
          {label}
          {state === "skip" ? "·跳過" : ""}
        </li>
      ))}
    </ol>
  );
}

export function YesterdayBar({ onRestart }: { onRestart: () => void }) {
  return (
    <div className="banner">
      <p>這是昨天還沒完成的練習。</p>
      <button type="button" className="ghost" onClick={onRestart}>
        放棄，改做今天
      </button>
    </div>
  );
}

export function PlayButton({
  text,
  label,
  rate,
  testId,
}: {
  text: string;
  label: string;
  rate: SpeechRate;
  testId?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  return (
    <div className="play">
      <button
        type="button"
        className="secondary"
        data-testid={testId}
        disabled={busy}
        onClick={() => {
          setBusy(true);
          speak(text, rate)
            .then((result) => {
              if (result.british === false) {
                setNote("這支手機目前沒有英文（英國）語音，先用其他英語語音。可以到「設定」→「輔助使用」→「朗讀內容」→「聲音」，看有沒有 English (UK)。");
              }
            })
            .catch(() => setNote("這支瀏覽器現在不能朗讀。"))
            .finally(() => setBusy(false));
        }}
      >
        {busy ? "播放中…" : label}
      </button>
      {note ? <p className="note">{note}</p> : null}
    </div>
  );
}

export function MineButton({ recordingId, label = "聽我的" }: { recordingId: string | null; label?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="secondary"
      data-testid="play-mine"
      disabled={!recordingId || busy}
      onClick={() => {
        if (!recordingId) return;
        setBusy(true);
        loadRecording(recordingId)
          .then((found) => (found ? playBlob(found.blob) : undefined))
          .catch(() => undefined)
          .finally(() => setBusy(false));
      }}
    >
      {label}
    </button>
  );
}

export function CompareButton({
  text,
  recordingId,
  rate,
}: {
  text: string;
  recordingId: string | null;
  rate: SpeechRate;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="secondary"
      data-testid="play-compare"
      disabled={!recordingId || busy}
      onClick={() => {
        if (!recordingId) return;
        setBusy(true);
        loadRecording(recordingId)
          .then((found) => (found ? playReferenceThenMine(text, rate, found.blob) : undefined))
          .catch(() => undefined)
          .finally(() => setBusy(false));
      }}
    >
      對照播放
    </button>
  );
}

export function Recorder({
  existingId,
  maxSeconds,
  onSaved,
}: {
  existingId: string | null;
  maxSeconds: number;
  onSaved: (id: string) => void;
}) {
  const [phase, setPhase] = useState<"idle" | "recording" | "saved" | "error">(existingId ? "saved" : "idle");
  const [seconds, setSeconds] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (existingId) setPhase("saved");
  }, [existingId]);

  useEffect(() => {
    return () => {
      stopRef.current?.();
      if (timer.current) window.clearInterval(timer.current);
      stopSpeech();
    };
  }, []);

  async function start() {
    setMessage(null);
    try {
      const recording = await startRecording(maxSeconds);
      stopRef.current = recording.stop;
      setPhase("recording");
      setSeconds(0);
      timer.current = window.setInterval(() => setSeconds((value) => value + 1), 1000);
      recording.done
        .then(async (take) => {
          const id = crypto.randomUUID();
          await saveRecording(id, take.blob, take.mime);
          onSaved(id);
          setPhase("saved");
        })
        .catch(() => {
          setPhase("error");
          setMessage("沒有錄到聲音。請再試一次。");
        })
        .finally(() => {
          if (timer.current) window.clearInterval(timer.current);
          stopRef.current = null;
        });
    } catch (error) {
      setPhase("error");
      setMessage(micErrorMessage(error));
    }
  }

  const label = phase === "recording" ? `停止 ${seconds} 秒` : phase === "saved" ? "重新錄音" : "錄音";
  return (
    <div className="recorder">
      <button
        type="button"
        className={phase === "recording" ? "rec live" : "rec"}
        data-testid="record"
        aria-pressed={phase === "recording"}
        onClick={() => {
          if (phase === "recording") stopRef.current?.();
          else void start();
        }}
      >
        {label}
      </button>
      {message ? <p className="note">{message}</p> : null}
    </div>
  );
}

export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}
