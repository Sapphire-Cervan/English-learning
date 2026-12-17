import { reviewFace, type Catalog } from "./catalog";
import { addDays } from "./date";
import { selectLesson } from "./plan";
import { buildVocabQuiz } from "./quiz";
import { displayedStreak, dueCards, freshCard, lessonTypeFor, mixIds, nextStreak, rateCard } from "./srs";
import type {
  AppData,
  Card,
  DayLog,
  LessonType,
  Mistake,
  OutputRecord,
  QuizQuestion,
  Rating,
  Session,
} from "./types";

export interface ReadyHome {
  kind: "ready";
  type: LessonType;
  dueCount: number;
  streak: number;
}

export interface ResumeHome {
  kind: "resume";
  session: Session;
  dueCount: number;
  streak: number;
  fromYesterday: boolean;
}

export interface DoneHome {
  kind: "done";
  session: Session;
  streak: number;
}

export type HomeModel = ReadyHome | ResumeHome | DoneHome;

function blankOutputs(): Session["outputs"] {
  return [
    { text: "", recordingId: null },
    { text: "", recordingId: null },
    { text: "", recordingId: null },
  ];
}

function newDay(session: Session): DayLog {
  return {
    date: session.date,
    type: session.type,
    learnedIds: [],
    practicedIds: [],
    recycled: session.recycled,
    ratings: [],
    quizMisses: [],
    flaggedSoundIds: [],
    outputIds: [],
    completed: false,
  };
}

function putDay(days: DayLog[], day: DayLog): DayLog[] {
  return [...days.filter((item) => item.date !== day.date), day].sort((a, b) =>
    a.date < b.date ? -1 : 1,
  );
}

function dayOf(days: DayLog[], session: Session): DayLog {
  return days.find((day) => day.date === session.date) ?? newDay(session);
}

function mistakeId(date: string, contentId: string, source: string): string {
  return `${date}:${contentId}:${source}:${Math.random().toString(36).slice(2, 8)}`;
}

export function homeModel(data: AppData, today: string): HomeModel {
  const streak = displayedStreak(data.meta.streak, data.meta.lastCompletedDate, today);
  const session = data.session;
  const dueCount = dueCards(data.cards, today).length;
  if (session?.completed && session.date === today) return { kind: "done", session, streak };
  if (session && !session.completed && session.date === today) {
    return { kind: "resume", session, dueCount, streak, fromYesterday: false };
  }
  if (session && !session.completed && session.date === addDays(today, -1)) {
    return { kind: "resume", session, dueCount, streak, fromYesterday: true };
  }
  return {
    kind: "ready",
    type: lessonTypeFor(data.meta.completedStudyDays),
    dueCount,
    streak,
  };
}

export function beginDay(data: AppData, today: string, catalog: Catalog): AppData {
  const home = homeModel(data, today);
  if (home.kind !== "ready") return data;
  const type = home.type;
  const selected = selectLesson(catalog, data.cards, type);
  const reviewIds = mixIds(
    dueCards(data.cards, today).map((card) => card.contentId),
    today,
  );
  const session: Session = {
    date: today,
    type,
    phase: reviewIds.length > 0 ? "review" : "learn",
    reviewIds,
    reviewIndex: 0,
    learnIds: selected.ids,
    recycled: selected.recycled,
    studyCursor: 0,
    quiz: null,
    quizIndex: 0,
    quizAnswered: [],
    soundRating: null,
    soundRecordingId: null,
    outputs: blankOutputs(),
    completed: false,
  };
  return { ...data, session, days: putDay(data.days, dayOf(data.days, session)) };
}

export function abandonSession(data: AppData): AppData {
  if (!data.session || data.session.completed) return data;
  return { ...data, session: null };
}

export function rateReview(data: AppData, rating: Rating, catalog: Catalog): AppData {
  const session = data.session;
  if (!session || session.phase !== "review") return data;
  const contentId = session.reviewIds[session.reviewIndex];
  const card = data.cards.find((item) => item.contentId === contentId);
  if (!card) return data;
  const updated = rateCard(card, rating, session.date);
  const cards = data.cards.map((item) => (item.contentId === contentId ? updated : item));
  const face = reviewFace(catalog, card.type, contentId);
  let mistakes = data.mistakes;
  let day = dayOf(data.days, session);
  day = {
    ...day,
    ratings: [...day.ratings, { contentId, type: card.type, rating }],
  };
  if (rating === "again") {
    mistakes = [
      ...mistakes,
      {
        id: mistakeId(session.date, contentId, "review"),
        type: card.type,
        contentId,
        createdAt: new Date().toISOString(),
        date: session.date,
        source: "review",
        prompt: face.prompt,
        wrongAnswer: null,
        correctAnswer: face.answer,
        explanation: face.explanation,
      } satisfies Mistake,
    ];
    if (card.type === "pronunciation" && !day.flaggedSoundIds.includes(contentId)) {
      day = { ...day, flaggedSoundIds: [...day.flaggedSoundIds, contentId] };
    }
  }
  const reviewIndex = session.reviewIndex + 1;
  const phase = reviewIndex >= session.reviewIds.length ? "learn" : "review";
  return {
    ...data,
    cards,
    mistakes,
    days: putDay(data.days, day),
    session: { ...session, reviewIndex, phase },
  };
}

export function setStudyCursor(data: AppData, cursor: number): AppData {
  const session = data.session;
  if (!session || session.phase !== "learn") return data;
  return { ...data, session: { ...session, studyCursor: cursor } };
}

export function openQuiz(data: AppData, catalog: Catalog): AppData {
  const session = data.session;
  if (!session || session.phase !== "learn" || session.quiz) return data;
  const quiz = questionsFor(session, catalog);
  if (!quiz) return data;
  return { ...data, session: { ...session, quiz, quizIndex: 0, quizAnswered: [] } };
}

function questionsFor(session: Session, catalog: Catalog): QuizQuestion[] | null {
  if (session.type === "vocab") {
    const words = session.learnIds
      .map((id) => catalog.words.find((word) => word.id === id))
      .filter((word): word is NonNullable<typeof word> => Boolean(word));
    if (words.length < 3) return null;
    return buildVocabQuiz(words);
  }
  if (session.type === "grammar") {
    const point = catalog.points.find((item) => item.id === session.learnIds[0]);
    return point ? point.questions.map((question) => ({ ...question, contentId: point.id })) : null;
  }
  return null;
}

export function answerQuiz(data: AppData, choice: number): AppData {
  const session = data.session;
  if (!session?.quiz) return data;
  const question = session.quiz[session.quizIndex];
  if (!question) return data;
  if (session.quizAnswered.some((item) => item.questionId === question.id)) return data;
  if (choice < 0 || choice >= question.choices.length) return data;
  const correct = choice === question.answerIndex;
  const quizAnswered = [...session.quizAnswered, { questionId: question.id, choice, correct }];
  let mistakes = data.mistakes;
  let day = dayOf(data.days, session);
  if (!correct) {
    mistakes = [
      ...mistakes,
      {
        id: mistakeId(session.date, question.contentId, question.id),
        type: session.type,
        contentId: question.contentId,
        createdAt: new Date().toISOString(),
        date: session.date,
        source: "quiz",
        prompt: question.prompt,
        wrongAnswer: question.choices[choice],
        correctAnswer: question.choices[question.answerIndex],
        explanation: question.explanation,
      },
    ];
    day = {
      ...day,
      quizMisses: [
        ...day.quizMisses,
        {
          contentId: question.contentId,
          type: session.type,
          prompt: question.prompt,
          wrong: question.choices[choice],
          correct: question.choices[question.answerIndex],
          explanation: question.explanation,
        },
      ],
    };
  }
  return {
    ...data,
    mistakes,
    days: putDay(data.days, day),
    session: { ...session, quizAnswered },
  };
}

export function continueQuiz(data: AppData): AppData {
  const session = data.session;
  if (!session?.quiz || session.phase !== "learn") return data;
  const question = session.quiz[session.quizIndex];
  if (!question || !session.quizAnswered.some((item) => item.questionId === question.id)) return data;
  if (session.quizIndex < session.quiz.length - 1) {
    return { ...data, session: { ...session, quizIndex: session.quizIndex + 1 } };
  }
  const cards = introduceNewCards(data.cards, session);
  const day = notePractice(dayOf(data.days, session), data.cards, cards, session);
  return {
    ...data,
    cards,
    days: putDay(data.days, day),
    session: { ...session, phase: "output" },
  };
}

export function rateNewSound(data: AppData, rating: Rating, catalog: Catalog): AppData {
  const session = data.session;
  if (!session || session.phase !== "learn" || session.type !== "pronunciation") return data;
  const contentId = session.learnIds[0];
  if (!contentId || session.soundRating) return data;
  const existing = data.cards.find((card) => card.contentId === contentId);
  const base = existing ?? freshCard(contentId, "pronunciation", session.date, session.date);
  const updated = rateCard(base, rating, session.date);
  const cards = existing
    ? data.cards.map((card) => (card.contentId === contentId ? updated : card))
    : [...data.cards, updated];
  let mistakes = data.mistakes;
  let day = dayOf(data.days, session);
  day = {
    ...day,
    ratings: [...day.ratings, { contentId, type: "pronunciation", rating }],
  };
  if (rating === "again") {
    const face = reviewFace(catalog, "pronunciation", contentId);
    mistakes = [
      ...mistakes,
      {
        id: mistakeId(session.date, contentId, "pronunciation"),
        type: "pronunciation",
        contentId,
        createdAt: new Date().toISOString(),
        date: session.date,
        source: "pronunciation",
        prompt: face.prompt,
        wrongAnswer: "還不夠接近",
        correctAnswer: face.answer,
        explanation: face.explanation,
      },
    ];
    if (!day.flaggedSoundIds.includes(contentId)) {
      day = { ...day, flaggedSoundIds: [...day.flaggedSoundIds, contentId] };
    }
  }
  day = notePractice(day, data.cards, cards, session);
  return {
    ...data,
    cards,
    mistakes,
    days: putDay(data.days, day),
    session: { ...session, soundRating: rating, phase: "output" },
  };
}

export function setSoundRecording(data: AppData, recordingId: string): AppData {
  const session = data.session;
  if (!session) return data;
  return { ...data, session: { ...session, soundRecordingId: recordingId } };
}

function introduceNewCards(cards: Card[], session: Session): Card[] {
  const next = [...cards];
  for (const contentId of session.learnIds) {
    if (next.some((card) => card.contentId === contentId)) continue;
    next.push(freshCard(contentId, session.type, session.date, addDays(session.date, 1)));
  }
  return next;
}

function notePractice(day: DayLog, before: Card[], after: Card[], session: Session): DayLog {
  const had = new Set(before.map((card) => card.contentId));
  const learned = after.filter((card) => !had.has(card.contentId)).map((card) => card.contentId);
  const practiced = session.learnIds.filter((id) => had.has(id));
  return {
    ...day,
    learnedIds: unique([...day.learnedIds, ...learned]),
    practicedIds: unique([...day.practicedIds, ...practiced]),
    recycled: session.recycled,
  };
}

function unique(ids: string[]): string[] {
  return [...new Set(ids)];
}

export function setOutputText(data: AppData, index: number, text: string): AppData {
  const session = data.session;
  if (!session || session.phase !== "output" || index < 0 || index > 2) return data;
  const outputs = session.outputs.map((slot, slotIndex) => (slotIndex === index ? { ...slot, text } : slot));
  return { ...data, session: { ...session, outputs } };
}

export function setOutputRecording(data: AppData, index: number, recordingId: string): AppData {
  const session = data.session;
  if (!session || index < 0 || index > 2) return data;
  const outputs = session.outputs.map((slot, slotIndex) =>
    slotIndex === index ? { ...slot, recordingId } : slot,
  );
  return { ...data, session: { ...session, outputs } };
}

export function canFinish(session: Session | null): boolean {
  if (!session || session.phase !== "output") return false;
  return session.outputs.length === 3 && session.outputs.every((slot) => slot.text.trim().length > 0 || slot.recordingId);
}

export function finishDay(data: AppData): AppData {
  const session = data.session;
  if (!session || session.completed || !canFinish(session)) return data;
  const records: OutputRecord[] = session.outputs.map((slot, index) => ({
    id: `${session.date}:${index}`,
    date: session.date,
    index,
    text: slot.text.trim(),
    recordingId: slot.recordingId,
    type: session.type,
  }));
  const day = dayOf(data.days, session);
  const completedDay: DayLog = { ...day, completed: true, outputIds: records.map((record) => record.id) };
  const meta = {
    ...data.meta,
    streak: nextStreak(data.meta.streak, data.meta.lastCompletedDate, session.date),
    lastCompletedDate: session.date,
    completedStudyDays: data.meta.completedStudyDays + 1,
  };
  return {
    ...data,
    meta,
    days: putDay(data.days, completedDay),
    outputs: [...data.outputs.filter((item) => item.date !== session.date), ...records],
    session: { ...session, phase: "done", completed: true },
  };
}

export function removeMistakeGroup(data: AppData, contentId: string): AppData {
  return { ...data, mistakes: data.mistakes.filter((mistake) => mistake.contentId !== contentId) };
}

