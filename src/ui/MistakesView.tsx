import { useState } from "react";
import { catalog } from "../content/data";
import { TYPE_LABEL, itemLabel, reviewFace } from "../domain/catalog";
import type { LessonType, Mistake } from "../domain/types";
import { useStore } from "../state/store";
import { PlayButton } from "./bits";

const TABS: LessonType[] = ["vocab", "grammar", "pronunciation"];

export function MistakesView() {
  const store = useStore();
  const [tab, setTab] = useState<LessonType>("vocab");
  const groups = group(store.data.mistakes.filter((mistake) => mistake.type === tab));
  return (
    <div className="stack">
      <h1>錯題本</h1>
      <p className="muted">隨時可以再看。點「我會了」就從這裡移出，不會改掉複習的日期。</p>
      <div className="tabs inline" role="tablist">
        {TABS.map((type) => {
          const count = store.data.mistakes.filter((mistake) => mistake.type === type).length;
          return (
            <button
              key={type}
              type="button"
              role="tab"
              aria-selected={tab === type}
              className={tab === type ? "on" : ""}
              data-testid={`mistake-tab-${type}`}
              onClick={() => setTab(type)}
            >
              {TYPE_LABEL[type]} {count}
            </button>
          );
        })}
      </div>
      {groups.length === 0 ? <p className="card empty">這個分類還沒有錯題。</p> : null}
      {groups.map((item) => {
        const face = reviewFace(catalog, item.latest.type, item.latest.contentId);
        return (
          <article className="card" key={item.latest.contentId} data-testid="mistake-card">
            <p className="kicker">{sourceLabel(item.latest.source)}</p>
            <h2>{itemLabel(catalog, item.latest.type, item.latest.contentId)}</h2>
            {item.count > 1 ? <p className="fine">這個項目有 {item.count} 次紀錄，下面是最近一次。</p> : null}
            {item.latest.prompt ? <p className="prompt">{item.latest.prompt}</p> : null}
            {item.latest.wrongAnswer ? <p className="muted">你的答案：{item.latest.wrongAnswer}</p> : null}
            {item.latest.correctAnswer ? <p>正解：{item.latest.correctAnswer}</p> : null}
            {item.latest.explanation ? <p className="body">{item.latest.explanation}</p> : null}
            {face.speak ? <PlayButton text={face.speak} label="再聽一次" rate={store.data.meta.speechRate} /> : null}
            <button type="button" className="secondary" onClick={() => store.forgetMistake(item.latest.contentId)}>
              我會了
            </button>
          </article>
        );
      })}
    </div>
  );
}

function sourceLabel(source: Mistake["source"]): string {
  if (source === "quiz") return "小測驗答錯";
  if (source === "pronunciation") return "發音還不夠接近";
  return "複習時忘了";
}

function group(mistakes: Mistake[]): { latest: Mistake; count: number }[] {
  const map = new Map<string, Mistake[]>();
  for (const mistake of mistakes) {
    const list = map.get(mistake.contentId) ?? [];
    list.push(mistake);
    map.set(mistake.contentId, list);
  }
  return [...map.values()]
    .map((items) => ({
      count: items.length,
      latest: [...items].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0],
    }))
    .sort((a, b) => (a.latest.createdAt < b.latest.createdAt ? 1 : -1));
}
