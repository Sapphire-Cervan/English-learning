import type { Word } from "./catalog";
import { seededOrder } from "./srs";
import type { QuizQuestion } from "./types";

export function exampleContains(example: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^A-Za-z])${escaped}(?=[^A-Za-z]|$)`, "i").test(example);
}

export function gapExample(example: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`(^|[^A-Za-z])(${escaped})(?=[^A-Za-z]|$)`, "i");
  return example.replace(pattern, "$1_____");
}

export function buildVocabQuiz(words: Word[]): QuizQuestion[] {
  if (words.length < 3) {
    throw new Error("A vocabulary quiz needs at least 3 words.");
  }
  const [first, second, third] = words;
  const seed = words.map((word) => word.id).join("|");
  const meanings = seededOrder(
    words.map((word) => word.meaning),
    `${seed}:meaning`,
  );
  const spellings = seededOrder(
    words.map((word) => word.word),
    `${seed}:word`,
  );
  const gaps = seededOrder(
    words.map((word) => word.word),
    `${seed}:gap`,
  );
  return [
    {
      id: `${first.id}-meaning`,
      contentId: first.id,
      prompt: `「${first.word}」是什麼意思？`,
      choices: meanings,
      answerIndex: meanings.indexOf(first.meaning),
      explanation: `「${first.word}」的意思是「${first.meaning}」。例句：${first.example}（${first.exampleZh}）`,
    },
    {
      id: `${second.id}-word`,
      contentId: second.id,
      prompt: `「${second.meaning}」的英文是哪一個？`,
      choices: spellings,
      answerIndex: spellings.indexOf(second.word),
      explanation: `「${second.meaning}」是 ${second.word}（${second.ipa}）。例句：${second.example}`,
    },
    {
      id: `${third.id}-gap`,
      contentId: third.id,
      prompt: `選一個字，完成句子：${gapExample(third.example, third.word)}`,
      choices: gaps,
      answerIndex: gaps.indexOf(third.word),
      explanation: `完整的句子是：${third.example}（${third.exampleZh}）`,
    },
  ];
}
