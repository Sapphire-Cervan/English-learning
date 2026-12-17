import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { catalog } from "../content/data";
import { readToday } from "../domain/date";
import {
  abandonSession,
  answerQuiz,
  beginDay,
  continueQuiz,
  finishDay,
  homeModel,
  openQuiz,
  rateNewSound,
  rateReview,
  removeMistakeGroup,
  setOutputRecording,
  setOutputText,
  setSoundRecording,
  setStudyCursor,
  type HomeModel,
} from "../domain/engine";
import type { AppData, Rating } from "../domain/types";
import { emptyData, loadData, persistData, wipeData } from "../storage/db";
import { primeVoices } from "../media/speech";

type Tab = "today" | "mistakes" | "progress";
type Screen = "home" | "review" | "learn" | "output" | "done" | "mistakes" | "progress";

interface StoreValue {
  ready: boolean;
  error: string | null;
  saveError: string | null;
  today: string;
  data: AppData;
  home: HomeModel;
  tab: Tab;
  screen: Screen;
  fromYesterday: boolean;
  go: (tab: Tab) => void;
  start: () => void;
  restartToday: () => void;
  rate: (rating: Rating) => void;
  studyCursor: (cursor: number) => void;
  beginQuiz: () => void;
  choose: (choice: number) => void;
  nextQuestion: () => void;
  rateSound: (rating: Rating) => void;
  keepSoundRecording: (id: string) => void;
  writeOutput: (index: number, text: string) => void;
  keepOutputRecording: (index: number, id: string) => void;
  finish: () => void;
  forgetMistake: (contentId: string) => void;
  setRate: (rate: AppData["meta"]["speechRate"]) => void;
  dismissInstall: () => void;
  wipe: () => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

function screenFor(tab: Tab, home: HomeModel): Screen {
  if (tab === "mistakes") return "mistakes";
  if (tab === "progress") return "progress";
  if (home.kind === "done") return "done";
  if (home.kind === "resume") return home.session.phase;
  return "home";
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [data, setData] = useState<AppData>(emptyData());
  const [today, setToday] = useState(readToday());
  const [hash, setHash] = useState(() => window.location.hash);
  const ref = useRef(data);
  const queue = useRef(Promise.resolve());
  const textTimer = useRef<number | null>(null);
  const epoch = useRef(0);
  ref.current = data;

  useEffect(() => {
    primeVoices();
    const onPointer = () => primeVoices();
    window.addEventListener("pointerdown", onPointer);
    let cancel = false;
    loadData()
      .then((loaded) => {
        if (cancel) return;
        ref.current = loaded;
        setData(loaded);
        setReady(true);
      })
      .catch(() => {
        if (!cancel) setError("無法在這支手機保存資料。請不要用無痕模式，並用 Safari 打開。");
      });
    const onHash = () => setHash(window.location.hash);
    const onShow = () => setToday(readToday());
    window.addEventListener("hashchange", onHash);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      cancel = true;
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, []);

  function enqueue() {
    const stamp = epoch.current;
    queue.current = queue.current
      .then(() => {
        if (stamp !== epoch.current) return;
        return persistData(ref.current);
      })
      .then(() => {
        if (stamp === epoch.current) setSaveError(null);
      })
      .catch(() => {
        if (stamp === epoch.current) setSaveError("剛剛沒有存好。請在這個畫面停留一下，再試一次。");
      });
  }

  function commit(recipe: (current: AppData) => AppData, delay = 0) {
    const next = recipe(ref.current);
    ref.current = next;
    setData(next);
    if (textTimer.current) window.clearTimeout(textTimer.current);
    if (delay > 0) textTimer.current = window.setTimeout(enqueue, delay);
    else enqueue();
  }

  const tab: Tab = hash === "#/mistakes" ? "mistakes" : hash === "#/progress" ? "progress" : "today";
  const home = homeModel(data, today);
  const value = useMemo<StoreValue>(() => {
    return {
      ready,
      error,
      saveError,
      today,
      data,
      home,
      tab,
      screen: screenFor(tab, home),
      fromYesterday: home.kind === "resume" && home.fromYesterday,
      go: (next) => {
        const target = next === "mistakes" ? "#/mistakes" : next === "progress" ? "#/progress" : "#/";
        if (window.location.hash === target) setHash(target);
        else window.location.hash = target;
      },
      start: () => commit((current) => beginDay(current, readToday(), catalog)),
      restartToday: () => commit((current) => beginDay(abandonSession(current), readToday(), catalog)),
      rate: (rating) => commit((current) => rateReview(current, rating, catalog)),
      studyCursor: (cursor) => commit((current) => setStudyCursor(current, cursor)),
      beginQuiz: () => commit((current) => openQuiz(current, catalog)),
      choose: (choice) => commit((current) => answerQuiz(current, choice)),
      nextQuestion: () => commit((current) => continueQuiz(current)),
      rateSound: (rating) => commit((current) => rateNewSound(current, rating, catalog)),
      keepSoundRecording: (id) => commit((current) => setSoundRecording(current, id)),
      writeOutput: (index, text) => commit((current) => setOutputText(current, index, text), 250),
      keepOutputRecording: (index, id) => commit((current) => setOutputRecording(current, index, id)),
      finish: () => commit((current) => finishDay(current)),
      forgetMistake: (contentId) => commit((current) => removeMistakeGroup(current, contentId)),
      setRate: (rate) => commit((current) => ({ ...current, meta: { ...current.meta, speechRate: rate } })),
      dismissInstall: () =>
        commit((current) => ({ ...current, meta: { ...current.meta, installDismissed: true } })),
      wipe: async () => {
        epoch.current += 1;
        if (textTimer.current) window.clearTimeout(textTimer.current);
        await wipeData();
        const fresh = emptyData();
        ref.current = fresh;
        setData(fresh);
      },
    };
    // commit is stable enough for this single-user screen; data/home/tab drive renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, error, saveError, today, data, home, tab]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("Store missing");
  return value;
}
