import { useState } from "react";
import { catalog } from "../content/data";
import { soundById } from "../domain/catalog";
import { isSunday } from "../domain/date";
import { currentWeek, formalWeek, renderWeek, renderWeeklyReview } from "../domain/weekly";
import { useStore } from "../state/store";

export function ProgressView() {
  const store = useStore();
  const [copied, setCopied] = useState<string | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const vocab = store.data.cards.filter((card) => card.type === "vocab").length;
  const sounds = store.data.cards.filter((card) => card.type === "pronunciation").length;
  const grammar = store.data.cards.filter((card) => card.type === "grammar").length;
  const formal = formalWeek(store.today);
  const formalText = renderWeeklyReview(store.data, catalog, store.today);
  const running = currentWeek(store.today);
  const runningText = renderWeek(store.data, catalog, running);
  const sunday = isSunday(store.today);
  const flagged = store.data.cards.filter((card) => card.flagged);
  async function copy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
    } catch {
      setCopied("manual");
    }
  }
  return (
    <div className="stack">
      <h1>進度</h1>
      <div className="stats">
        <p data-testid="progress-vocab">
          <strong>{vocab}</strong>
          <span>單字 / {catalog.words.length}</span>
        </p>
        <p data-testid="progress-sounds">
          <strong>{sounds}</strong>
          <span>發音 / {catalog.sounds.length}</span>
        </p>
        <p data-testid="progress-grammar">
          <strong>{grammar}</strong>
          <span>文法 / {catalog.points.length}</span>
        </p>
      </div>
      <p className="streak">連續學習 {store.data.meta.streak} 天</p>
      {flagged.length > 0 ? (
        <section className="card">
          <p className="kicker">還不夠接近的音</p>
          <ul className="plain">
            {flagged.map((card) => {
              const sound = soundById(catalog, card.contentId);
              return <li key={card.contentId}>{sound ? `${sound.ipa} ${sound.nameZh}` : card.contentId}</li>;
            })}
          </ul>
        </section>
      ) : null}
      <section className="card">
        <p className="kicker">{sunday ? "週日自動整理" : "上一個完整的週"}</p>
        <h2>{formal.title}</h2>
        <pre className="review" data-testid="weekly-text">
          {formalText}
        </pre>
        <button type="button" className="primary" data-testid="copy-week" onClick={() => void copy(formalText, "formal")}>
          {copied === "formal" ? "已複製" : `複製${formal.title}`}
        </button>
        {copied === "manual" ? <p className="note">無法直接複製。請長按上面的文字，選取後複製。</p> : null}
      </section>
      {!sunday ? (
        <section className="card">
          <h2>本週進度</h2>
          <p className="muted">週日會把這一週整理成「本週回顧」。現在也可以先複製給家教。</p>
          <pre className="review">{runningText}</pre>
          <button type="button" className="secondary" onClick={() => void copy(runningText, "current")}>
            {copied === "current" ? "已複製" : "複製本週進度"}
          </button>
        </section>
      ) : null}
      <section className="card">
        <h2>怎麼用</h2>
        <ol className="guide">
          <li>每天大約 25 分鐘：先複習到期的卡片，再學一項新內容，最後說或寫三句。</li>
          <li>複習先自己想，再翻面。忘了會在明天再出現，並放進錯題本。有點難是 3 天後。記得從一週開始，之後會愈來愈久。</li>
          <li>新內容三天輪一次：發音、單字、文法。只有完成的那一天才算，沒練的日子不會跳過。</li>
          <li>發音先聽 BBC 的影片和英式朗讀，再錄音跟讀，用對照播放比較。</li>
        </ol>
      </section>
      <section className="card">
        <h2>加到 iPhone 主畫面</h2>
        <ol className="guide">
          <li>用 Safari 打開這個網頁。LINE 或 Chrome 裡的分享選單可能沒有這個選項。</li>
          <li>點下方或上方的「分享」圖示。</li>
          <li>往下滑，點「加入主畫面」，再點「加入」。</li>
          <li>之後從主畫面的「每日英文」打開，就會像 App 一樣，沒有瀏覽器的網址列。</li>
        </ol>
        <p className="fine">第一次錄音請點「允許」。如果沒有聲音，到「設定」→ Safari → 麥克風，或「設定」→ 每日英文，確認麥克風是開的。</p>
      </section>
      <section className="card">
        <h2>朗讀速度</h2>
        <div className="button-row">
          <button
            type="button"
            className={store.data.meta.speechRate === "slow" ? "secondary on" : "secondary"}
            onClick={() => store.setRate("slow")}
          >
            慢
          </button>
          <button
            type="button"
            className={store.data.meta.speechRate === "normal" ? "secondary on" : "secondary"}
            onClick={() => store.setRate("normal")}
          >
            普通
          </button>
        </div>
      </section>
      <section className="card">
        <h2>這支手機上的資料</h2>
        <p className="muted">進度、錯題和錄音都只存在這支手機，沒有帳號，也沒有傳到伺服器。</p>
        {confirmWipe ? (
          <div className="stack tight">
            <p>清除後無法復原。</p>
            <button
              type="button"
              className="danger"
              onClick={() => {
                void store.wipe();
                setConfirmWipe(false);
              }}
            >
              清除全部
            </button>
            <button type="button" className="secondary" onClick={() => setConfirmWipe(false)}>
              取消
            </button>
          </div>
        ) : (
          <button type="button" className="secondary" onClick={() => setConfirmWipe(true)}>
            清除練習資料
          </button>
        )}
      </section>
      {store.saveError ? <p className="note">{store.saveError}</p> : null}
    </div>
  );
}
