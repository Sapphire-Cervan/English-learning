import { catalog } from "../content/data";
import { itemLabel } from "../domain/catalog";
import { useStore } from "../state/store";

export function DoneView() {
  const store = useStore();
  const session = store.data.session;
  const day = store.data.days.find((item) => item.date === session?.date);
  const learned = day?.learnedIds ?? [];
  const practiced = day?.practicedIds ?? [];
  return (
    <div className="stack">
      <div className="done-mark" aria-hidden="true">
        好
      </div>
      <h1 data-testid="done-title">今天的練習完成了</h1>
      <p className="body">休息一下，明天再來。今天不會再有新的內容。</p>
      <p className="streak" data-testid="streak">
        連續學習 {store.data.meta.streak} 天
      </p>
      {learned.length > 0 ? (
        <section className="card">
          <p className="kicker">今天新學的</p>
          <ul className="plain">
            {learned.map((id) => (
              <li key={id}>{session ? itemLabel(catalog, session.type, id) : id}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {practiced.length > 0 ? (
        <section className="card">
          <p className="kicker">今天再練的</p>
          <ul className="plain">
            {practiced.map((id) => (
              <li key={id}>{session ? itemLabel(catalog, session.type, id) : id}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <button type="button" className="secondary" onClick={() => store.go("progress")}>
        看進度
      </button>
    </div>
  );
}
