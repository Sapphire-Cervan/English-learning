export type LessonType = "pronunciation" | "vocab" | "grammar";

export type Rating = "again" | "hard" | "good";

export interface Card {
  contentId: string;
  type: LessonType;
  due: string;
  nextGoodDays: number;
  introducedOn: string;
  lastRating: Rating | null;
  lastReviewed: string | null;
  flagged: boolean;
}

export interface Mistake {
  id: string;
  type: LessonType;
  contentId: string;
  createdAt: string;
  date: string;
  source: "review" | "quiz" | "pronunciation";
  prompt: string | null;
  wrongAnswer: string | null;
  correctAnswer: string | null;
  explanation: string | null;
}

export interface RatingLog {
  contentId: string;
  type: LessonType;
  rating: Rating;
}

export interface QuizMiss {
  contentId: string;
  type: LessonType;
  prompt: string;
  wrong: string;
  correct: string;
  explanation: string;
}

export interface DayLog {
  date: string;
  type: LessonType;
  learnedIds: string[];
  practicedIds: string[];
  recycled: boolean;
  ratings: RatingLog[];
  quizMisses: QuizMiss[];
  flaggedSoundIds: string[];
  outputIds: string[];
  completed: boolean;
}

export interface OutputSlot {
  text: string;
  recordingId: string | null;
}

export interface QuizQuestion {
  id: string;
  contentId: string;
  prompt: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
}

export interface Session {
  date: string;
  type: LessonType;
  phase: "review" | "learn" | "output" | "done";
  reviewIds: string[];
  reviewIndex: number;
  learnIds: string[];
  recycled: boolean;
  studyCursor: number;
  quiz: QuizQuestion[] | null;
  quizIndex: number;
  quizAnswered: { questionId: string; choice: number; correct: boolean }[];
  soundRating: Rating | null;
  soundRecordingId: string | null;
  outputs: OutputSlot[];
  completed: boolean;
}

export interface OutputRecord {
  id: string;
  date: string;
  index: number;
  text: string;
  recordingId: string | null;
  type: LessonType;
}

export interface Meta {
  streak: number;
  lastCompletedDate: string | null;
  completedStudyDays: number;
  speechRate: "slow" | "normal";
  installDismissed: boolean;
}

export interface AppData {
  meta: Meta;
  cards: Card[];
  mistakes: Mistake[];
  days: DayLog[];
  session: Session | null;
  outputs: OutputRecord[];
}

export const emptyMeta = (): Meta => ({
  streak: 0,
  lastCompletedDate: null,
  completedStudyDays: 0,
  speechRate: "slow",
  installDismissed: false,
});
