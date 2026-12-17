import { catalog } from "../content/data";
import { formatChineseDate, greeting } from "../domain/date";
import { TYPE_LABEL } from "../domain/catalog";
import { displayedStreak } from "../domain/srs";
import { useStore } from "../state/store";
import { isStandalone } from "./bits";

const BLURB = {
  pronunciation: "一個英式英語的音",
  vocab: "一組日常生活的單字",
  grammar: "一個文法重點",
} as const;

export function HomeView() {
  const store = useStore();
  if (store.home.kind !== "ready") return null;
  const { type, dueCount } = store.home;
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  const showInstall = !store.data.meta.installDismissed && !isStandalone();
  const last = store.data.meta.lastCompletedDate;
  const visibleStreak = displayedStreak(store.data.meta.streak, last, store.today);
  return (
    <div className="stack">
      <div>
        <p className="kicker">{greeting()}，Cervan</p>
        <h1>今天的 25 分鐘</h1>
      </div>
      <p className="streak" data-testid="streak">
        連續學習 {visibleStreak} 天
      </p>
      {visibleStreak === 0 ? (
        <p className="muted">
          {last
            ? `上次完成是 ${formatChineseDate(last)}。完成今天會從 1 天重新算。`
            : "完成今天，就開始計算連續天數。"}
        </p>
      ) : null}
      <section className="card">
        <p className="kicker">複習 · 約 10 分鐘</p>
        <p className="stat" data-testid="due-count">
          {dueCount > 0 ? `今天要複習 ${dueCount} 張` : "今天沒有要複習的卡片"}
        </p>
        <p className="muted">{dueCount > 0 ? "單字、文法和發音會混在一起。" : "這一步會跳過，直接學新的。"}</p>
      </section>
      <section className="card">
        <p className="kicker">新內容 · 約 10 分鐘</p>
        <p className="stat" data-testid="today-type">
          {TYPE_LABEL[type]}
        </p>
        <p className="muted">{BLURB[type]}</p>
      </section>
      <button type="button" className="primary" data-testid="home-start" onClick={store.start}>
        開始今天的練習
      </button>
      <p className="muted">最後約 5 分鐘，用今天的內容說或寫三句關於自己的話。資料只留在這支手機。</p>
      {offline ? <p className="note">目前沒有網路。練習和錄音仍可用；BBC 影片需要網路。</p> : null}
      {showInstall ? (
        <div className="banner">
          <p>用 iPhone Safari 的「分享」→「加入主畫面」，之後就能像 App 一樣打開。</p>
          <button type="button" className="ghost" onClick={store.dismissInstall}>
            知道了
          </button>
        </div>
      ) : null}
      <p className="fine">
        內容輪流是發音、單字、文法。每完成一天才換下一類，缺席不會跳過。單字共 {catalog.words.length} 個，文法{" "}
        {catalog.points.length} 點，發音 {catalog.sounds.length} 個音。
      </p>
    </div>
  );
}
