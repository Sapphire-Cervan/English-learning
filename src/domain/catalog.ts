import type { LessonType, QuizQuestion } from "./types";

export interface Unit {
  id: string;
  title: string;
  source: string;
}

export interface Word {
  id: string;
  unitId: string;
  word: string;
  ipa: string;
  posZh: string;
  meaning: string;
  example: string;
  exampleZh: string;
}

export interface GrammarExample {
  en: string;
  zh: string;
}

export interface GrammarPoint {
  id: string;
  level: "A1" | "A2";
  title: string;
  titleZh: string;
  examples: GrammarExample[];
  ruleZh: string;
  shortRuleZh: string;
  reviewPrompt: string;
  reviewAnswer: string;
  questions: QuizQuestion[];
}

export interface SoundExample {
  word: string;
  ipa: string;
  meaning: string;
}

export interface Sound {
  id: string;
  ipa: string;
  group: "short-vowel" | "long-vowel" | "diphthong" | "consonant";
  groupZh: string;
  nameZh: string;
  tipZh: string;
  youtubeId: string;
  examples: SoundExample[];
  sentence: string;
  sentenceZh: string;
}

export interface Catalog {
  playlistUrl: string;
  units: Unit[];
  words: Word[];
  points: GrammarPoint[];
  sounds: Sound[];
}

export const TYPE_LABEL: Record<LessonType, string> = {
  pronunciation: "發音",
  vocab: "單字",
  grammar: "文法",
};

export function unitOf(catalog: Catalog, unitId: string): Unit | undefined {
  return catalog.units.find((unit) => unit.id === unitId);
}

export function wordById(catalog: Catalog, id: string): Word | undefined {
  return catalog.words.find((word) => word.id === id);
}

export function pointById(catalog: Catalog, id: string): GrammarPoint | undefined {
  return catalog.points.find((point) => point.id === id);
}

export function soundById(catalog: Catalog, id: string): Sound | undefined {
  return catalog.sounds.find((sound) => sound.id === id);
}

export function itemLabel(catalog: Catalog, type: LessonType, id: string): string {
  if (type === "vocab") return wordById(catalog, id)?.word ?? id;
  if (type === "grammar") {
    const point = pointById(catalog, id);
    return point ? `${point.title} ${point.titleZh}` : id;
  }
  const sound = soundById(catalog, id);
  return sound ? `${sound.ipa} ${sound.nameZh}` : id;
}

export function reviewFace(
  catalog: Catalog,
  type: LessonType,
  id: string,
): { prompt: string; answer: string; explanation: string; speak: string | null } {
  if (type === "vocab") {
    const word = wordById(catalog, id);
    if (!word) return { prompt: id, answer: "", explanation: "", speak: null };
    return {
      prompt: `「${word.word}」是什麼意思？`,
      answer: `${word.meaning}（${word.posZh}）`,
      explanation: `${word.example}\n${word.exampleZh}`,
      speak: word.word,
    };
  }
  if (type === "grammar") {
    const point = pointById(catalog, id);
    if (!point) return { prompt: id, answer: "", explanation: "", speak: null };
    return {
      prompt: point.reviewPrompt,
      answer: point.reviewAnswer,
      explanation: point.shortRuleZh,
      speak: point.reviewPrompt.replace("___", point.reviewAnswer),
    };
  }
  const sound = soundById(catalog, id);
  if (!sound) return { prompt: id, answer: "", explanation: "", speak: null };
  return {
    prompt: `${sound.ipa} 這個音怎麼發？`,
    answer: sound.examples.map((example) => example.word).join(" · "),
    explanation: sound.tipZh,
    speak: sound.examples[0]?.word ?? null,
  };
}
