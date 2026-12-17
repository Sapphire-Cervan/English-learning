import { catalog } from "../content/data";
import { TYPE_LABEL, itemLabel, soundById, wordById } from "../domain/catalog";
import { canFinish } from "../domain/engine";
import { useStore } from "../state/store";
import { MineButton, PlayButton, Recorder, Steps, YesterdayBar } from "./bits";

const INTRO = {
  pronunciation: "用今天的音，說或寫三句關於自己的短句。可以先用今天的例字。",
  vocab: "用今天的單字，說或寫三句關於自己的生活。",
  grammar: "用今天的文法，說或寫三句關於自己。",
} as const;

export function OutputView() {
  const store = useStore();
  const session = store.data.session;
  if (!session || session.phase !== "output") return null;
  const ready = canFinish(session);
  return (
    <div className="stack">
      {store.fromYesterday ? <YesterdayBar onRestart={store.restartToday} /> : null}
      <Steps session={session} />
      <p className="kicker">輸出 · 約 5 分鐘</p>
      <h1>三句關於自己的話</h1>
      <p className="body">{INTRO[session.type]}</p>
      <div className="chips">
        {session.learnIds.map((id) => {
          const spoken =
            session.type === "vocab"
              ? wordById(catalog, id)?.word
              : session.type === "pronunciation"
                ? soundById(catalog, id)?.examples[0]?.word
                : null;
          return (
            <div key={id} className="chip static">
              <span>{itemLabel(catalog, session.type, id)}</span>
              {spoken ? <PlayButton text={spoken} label="聽" rate={store.data.meta.speechRate} /> : null}
            </div>
          );
        })}
      </div>
      <p className="fine">今天的{TYPE_LABEL[session.type]}。每一句可以打字，也可以只錄音。</p>
      {session.outputs.map((slot, index) => (
        <section className="card" key={index}>
          <p className="kicker">第 {index + 1} 句</p>
          <textarea
            lang="en"
            rows={3}
            data-testid={`output-${index}`}
            placeholder={["例如：I wake up at seven.", "例如：I live in Taiwan.", "例如：I study English."][index]}
            value={slot.text}
            onChange={(event) => store.writeOutput(index, event.target.value)}
          />
          <div className="button-row">
            <Recorder
              existingId={slot.recordingId}
              maxSeconds={40}
              onSaved={(id) => store.keepOutputRecording(index, id)}
            />
            <MineButton recordingId={slot.recordingId} />
          </div>
        </section>
      ))}
      <button type="button" className="primary" data-testid="finish-day" disabled={!ready} onClick={store.finish}>
        完成今天
      </button>
      {!ready ? <p className="fine">三句都要有文字或錄音，才能結束今天。</p> : null}
    </div>
  );
}
