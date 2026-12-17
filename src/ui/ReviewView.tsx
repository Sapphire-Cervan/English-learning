import { useState } from "react";
import { catalog } from "../content/data";
import { pointById, reviewFace, soundById, wordById } from "../domain/catalog";
import type { Rating } from "../domain/types";
import { useStore } from "../state/store";
import { PlayButton, Steps, YesterdayBar } from "./bits";

const RATINGS: { id: Rating; label: string; hint: string; testId: string }[] = [
  { id: "again", label: "忘了", hint: "明天再出現，並放入錯題本", testId: "rate-again" },
  { id: "hard", label: "有點難", hint: "3 天後再出現", testId: "rate-hard" },
  { id: "good", label: "記得", hint: "1 週後再出現，之後會拉長", testId: "rate-good" },
];

export function ReviewView() {
  const store = useStore();
  const session = store.data.session;
  if (!session || session.phase !== "review") return null;
  const contentId = session.reviewIds[session.reviewIndex];
  if (!contentId) return null;
  const card = store.data.cards.find((item) => item.contentId === contentId);
  if (!card) return null;
  return <ReviewCard key={contentId} contentId={contentId} />;
}

function ReviewCard({ contentId }: { contentId: string }) {
  const store = useStore();
  const session = store.data.session;
  const [flipped, setFlipped] = useState(false);
  if (!session || session.phase !== "review") return null;
  const card = store.data.cards.find((item) => item.contentId === contentId);
  if (!card) return null;
  const face = reviewFace(catalog, card.type, contentId);
  const word = card.type === "vocab" ? wordById(catalog, contentId) : undefined;
  const point = card.type === "grammar" ? pointById(catalog, contentId) : undefined;
  const sound = card.type === "pronunciation" ? soundById(catalog, contentId) : undefined;
  return (
    <div className="stack">
      {store.fromYesterday ? <YesterdayBar onRestart={store.restartToday} /> : null}
      <Steps session={session} />
      <p className="kicker">
        第 {session.reviewIndex + 1} / {session.reviewIds.length} 張
      </p>
      <section className="card recall">
        {word ? (
          <>
            <p className="word">{word.word}</p>
            <p className="ipa-sm">{word.ipa}</p>
            <p className="muted">先想中文意思，再翻面。</p>
            <PlayButton text={word.word} label="聽這個字" rate={store.data.meta.speechRate} />
          </>
        ) : null}
        {point ? (
          <>
            <p className="kicker">文法 · {point.titleZh}</p>
            <p className="prompt">{point.reviewPrompt}</p>
            <p className="muted">先想空格，再翻面。</p>
          </>
        ) : null}
        {sound ? (
          <>
            <p className="ipa" data-testid="ipa">
              {sound.ipa}
            </p>
            <p className="muted">先想這個音怎麼發，再翻面。</p>
          </>
        ) : null}
        {!flipped ? (
          <button type="button" className="primary" data-testid="flip" onClick={() => setFlipped(true)}>
            翻面
          </button>
        ) : (
          <div className="answer">
            <p className="stat">{face.answer}</p>
            <p className="body">{face.explanation}</p>
            {word ? <PlayButton text={word.example} label="聽例句" rate={store.data.meta.speechRate} /> : null}
            {point ? (
              <PlayButton
                text={point.reviewPrompt.replace("___", point.reviewAnswer)}
                label="聽正確的句子"
                rate={store.data.meta.speechRate}
              />
            ) : null}
            {sound ? <PlayButton text={sound.examples[0].word} label="聽例字" rate={store.data.meta.speechRate} /> : null}
          </div>
        )}
      </section>
      {flipped ? (
        <div className="ratings">
          {RATINGS.map((rating) => (
            <button
              key={rating.id}
              type="button"
              className={`rate ${rating.id}`}
              data-testid={rating.testId}
              onClick={() => store.rate(rating.id)}
            >
              <span>{rating.label}</span>
              <small>{rating.hint}</small>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
