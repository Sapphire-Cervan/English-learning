import { useEffect } from "react";
import { StoreProvider, useStore } from "./state/store";
import { DoneView } from "./ui/DoneView";
import { HomeView } from "./ui/HomeView";
import { LearnView } from "./ui/LearnView";
import { MistakesView } from "./ui/MistakesView";
import { OutputView } from "./ui/OutputView";
import { ProgressView } from "./ui/ProgressView";
import { ReviewView } from "./ui/ReviewView";
import { Shell } from "./ui/Shell";

function Screens() {
  const store = useStore();
  const session = store.data.session;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [store.screen, store.tab, session?.phase, session?.reviewIndex, session?.quizIndex, session?.studyCursor]);
  if (!store.ready) {
    return (
      <Shell tab="today" onTab={() => undefined}>
        <p className="loading">正在準備今天的練習…</p>
      </Shell>
    );
  }
  if (store.error) {
    return (
      <Shell tab="today" onTab={() => undefined}>
        <p className="note">{store.error}</p>
      </Shell>
    );
  }
  return (
    <Shell tab={store.tab} onTab={store.go}>
      {store.screen === "home" ? <HomeView /> : null}
      {store.screen === "review" ? <ReviewView /> : null}
      {store.screen === "learn" ? <LearnView /> : null}
      {store.screen === "output" ? <OutputView /> : null}
      {store.screen === "done" ? <DoneView /> : null}
      {store.screen === "mistakes" ? <MistakesView /> : null}
      {store.screen === "progress" ? <ProgressView /> : null}
      {store.saveError && store.screen !== "progress" ? <p className="note">{store.saveError}</p> : null}
    </Shell>
  );
}

export function App() {
  return (
    <StoreProvider>
      <Screens />
    </StoreProvider>
  );
}
