import { useState } from "react";
import { catalog } from "../content/data";
import { TYPE_LABEL, pointById, soundById, unitOf, wordById } from "../domain/catalog";
import type { QuizQuestion, Rating, Session } from "../domain/types";
import { useStore } from "../state/store";
import { CompareButton, MineButton, PlayButton, Recorder, Steps, YesterdayBar } from "./bits";

export function LearnView() {
  const store = useStore();
  const session = store.data.session;
  if (!session || session.phase !== "learn") return null;
  return (
    <div className="stack">
      {store.fromYesterday ? <YesterdayBar onRestart={store.restartToday} /> : null}
      <Steps session={session} />
      {session.recycled ? <p className="note">這個類型的新內容都學過了。今天練最不熟的。</p> : null}
      {session.quiz ? <Quiz session={session} /> : <Study session={session} />}
    </div>
  );
}

function Study({ session }: { session: Session }) {
  if (session.type === "pronunciation") return <Pronunciation session={session} />;
  if (session.type === "vocab") return <Vocab session={session} />;
  return <Grammar session={session} />;
}

function Pronunciation({ session }: { session: Session }) {
  const store = useStore();
  const sound = soundById(catalog, session.learnIds[0] ?? "");
  const [pick, setPick] = useState(0);
  const [rating, setRating] = useState<Rating | null>(null);
  if (!sound) return <p>找不到這個音。</p>;
  const index = catalog.sounds.findIndex((item) => item.id === sound.id);
  const text = pick < 0 ? sound.sentence : sound.examples[pick]?.word ?? sound.examples[0].word;
  return (
    <>
      <p className="kicker">
        {TYPE_LABEL.pronunciation} · 第 {index + 1} / {catalog.sounds.length}
      </p>
      <section className="card">
        <p className="ipa" data-testid="ipa">
          {sound.ipa}
        </p>
        <p className="stat">{sound.nameZh}</p>
        <p className="body">{sound.tipZh}</p>
      </section>
      <section className="card">
        <p className="kicker">BBC 示範</p>
        <div className="video">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${sound.youtubeId}`}
            title={`${sound.nameZh}，BBC Learning English`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        <a
          className="textlink"
          href={`https://www.youtube.com/watch?v=${sound.youtubeId}&list=PLD6B222E02447DC07`}
          target="_blank"
          rel="noreferrer"
        >
          在 YouTube 打開這支 BBC 影片
        </a>
        <p className="fine">沒有網路時，先看上面的提示和例字，影片可以晚點再看。</p>
      </section>
      <section className="card">
        <p className="kicker">例字 · 英式發音</p>
        <div className="chips">
          {sound.examples.map((example, exampleIndex) => (
            <button
              key={example.word}
              type="button"
              className={pick === exampleIndex ? "chip on" : "chip"}
              onClick={() => setPick(exampleIndex)}
            >
              {example.word}
              <small>{example.meaning}</small>
            </button>
          ))}
          <button type="button" className={pick < 0 ? "chip on" : "chip"} onClick={() => setPick(-1)}>
            跟讀這句
            <small>{sound.sentence}</small>
          </button>
        </div>
        {pick >= 0 ? <p className="ipa-sm">{sound.examples[pick].ipa}</p> : <p className="body">{sound.sentenceZh}</p>}
        <div className="button-row">
          <PlayButton text={text} label="聽示範" rate={store.data.meta.speechRate} testId="play-reference" />
          <MineButton recordingId={session.soundRecordingId} />
          <CompareButton text={text} recordingId={session.soundRecordingId} rate={store.data.meta.speechRate} />
        </div>
        <Recorder existingId={session.soundRecordingId} maxSeconds={25} onSaved={store.keepSoundRecording} />
        <p className="fine">先聽，再錄音跟讀，然後用對照播放比一比。</p>
      </section>
      <div className="ratings">
        {(
          [
            ["again", "還不夠接近", "明天再練，並放入錯題本", "sound-again"],
            ["hard", "還可以", "3 天後再練", "sound-hard"],
            ["good", "很接近", "1 週後再聽，之後會拉長", "sound-good"],
          ] as const
        ).map(([id, label, hint, testId]) => (
          <button
            key={id}
            type="button"
            className={`rate ${id} ${rating === id ? "picked" : ""}`}
            data-testid={testId}
            onClick={() => setRating(id)}
          >
            <span>{label}</span>
            <small>{hint}</small>
          </button>
        ))}
      </div>
      <button
        type="button"
        className="primary"
        data-testid="sound-next"
        disabled={!rating}
        onClick={() => {
          if (rating) store.rateSound(rating);
        }}
      >
        下一步
      </button>
    </>
  );
}

function Vocab({ session }: { session: Session }) {
  const store = useStore();
  const word = wordById(catalog, session.learnIds[session.studyCursor] ?? "");
  const unit = word ? unitOf(catalog, word.unitId) : undefined;
  if (!word) return <p>找不到這個單字。</p>;
  const last = session.studyCursor >= session.learnIds.length - 1;
  return (
    <>
      <p className="kicker">
        {unit?.title} · 第 {session.studyCursor + 1} / {session.learnIds.length}
      </p>
      <section className="card">
        <p className="word">{word.word}</p>
        <p className="ipa-sm">{word.ipa}</p>
        <p className="muted">{word.posZh}</p>
        <p className="stat">{word.meaning}</p>
        <PlayButton text={word.word} label="聽發音" rate={store.data.meta.speechRate} testId="play-reference" />
        <p className="example">{word.example}</p>
        <p className="muted">{word.exampleZh}</p>
        <PlayButton text={word.example} label="聽例句" rate={store.data.meta.speechRate} />
      </section>
      <div className="button-row">
        <button
          type="button"
          className="secondary"
          disabled={session.studyCursor === 0}
          onClick={() => store.studyCursor(session.studyCursor - 1)}
        >
          上一個
        </button>
        {last ? (
          <button type="button" className="primary" data-testid="start-quiz" onClick={store.beginQuiz}>
            開始小測驗
          </button>
        ) : (
          <button
            type="button"
            className="primary"
            data-testid="study-next"
            onClick={() => store.studyCursor(session.studyCursor + 1)}
          >
            下一個字
          </button>
        )}
      </div>
    </>
  );
}

function Grammar({ session }: { session: Session }) {
  const store = useStore();
  const point = pointById(catalog, session.learnIds[0] ?? "");
  if (!point) return <p>找不到這個文法。</p>;
  const showRule = session.studyCursor > 0;
  return (
    <>
      <p className="kicker">
        {point.level} · {point.title}
      </p>
      <h1>{point.titleZh}</h1>
      <section className="card">
        <p className="kicker">先看例句</p>
        <ul className="examples">
          {point.examples.map((example) => (
            <li key={example.en}>
              <p className="example">{example.en}</p>
              <p className="muted">{example.zh}</p>
              <PlayButton text={example.en} label="聽這句" rate={store.data.meta.speechRate} />
            </li>
          ))}
        </ul>
      </section>
      {showRule ? (
        <section className="card">
          <p className="kicker">規則</p>
          <p className="body">{point.ruleZh}</p>
          <button type="button" className="primary" data-testid="start-quiz" onClick={store.beginQuiz}>
            開始小測驗
          </button>
        </section>
      ) : (
        <button type="button" className="primary" data-testid="see-rule" onClick={() => store.studyCursor(1)}>
          看今天的規則
        </button>
      )}
    </>
  );
}

function Quiz({ session }: { session: Session }) {
  const store = useStore();
  const question = session.quiz?.[session.quizIndex];
  if (!question) return null;
  const answered = session.quizAnswered.find((item) => item.questionId === question.id);
  return (
    <>
      <p className="kicker">
        小測驗 · 第 {session.quizIndex + 1} / {session.quiz?.length}
      </p>
      <Question question={question} answered={answered} onChoose={store.choose} />
      {answered ? (
        <button type="button" className="primary" data-testid="quiz-continue" onClick={store.nextQuestion}>
          {session.quizIndex + 1 === session.quiz?.length ? "完成，去說三句" : "下一題"}
        </button>
      ) : null}
    </>
  );
}

function Question({
  question,
  answered,
  onChoose,
}: {
  question: QuizQuestion;
  answered: { choice: number; correct: boolean } | undefined;
  onChoose: (choice: number) => void;
}) {
  return (
    <section className="card">
      <p className="prompt">{question.prompt}</p>
      <div className="choices">
        {question.choices.map((choice, index) => {
          let mark = "";
          if (answered && index === question.answerIndex) mark = "right";
          if (answered && index === answered.choice && !answered.correct) mark = "wrong";
          return (
            <button
              key={choice}
              type="button"
              className={`choice ${mark}`}
              data-testid="quiz-choice"
              data-index={index}
              disabled={Boolean(answered)}
              onClick={() => onChoose(index)}
            >
              {choice}
            </button>
          );
        })}
      </div>
      {answered && !answered.correct ? (
        <div className="explain" data-testid="explanation">
          <p className="kicker">解析</p>
          <p>{question.explanation}</p>
        </div>
      ) : null}
      {answered?.correct ? (
        <p className="goodline" data-testid="quiz-correct">
          答對了。
        </p>
      ) : null}
    </section>
  );
}
