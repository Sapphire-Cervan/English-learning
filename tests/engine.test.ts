import { describe, expect, it } from "vitest";
import type { Catalog } from "../src/domain/catalog";
import { addDays } from "../src/domain/date";
import {
  answerQuiz,
  beginDay,
  continueQuiz,
  finishDay,
  homeModel,
  openQuiz,
  rateNewSound,
  rateReview,
} from "../src/domain/engine";
import { lessonTypeFor } from "../src/domain/srs";
import type { AppData, QuizQuestion } from "../src/domain/types";
import { emptyMeta } from "../src/domain/types";

const today = "2026-12-17";

function question(id: string, answer: number): QuizQuestion {
  return {
    id,
    contentId: "be",
    prompt: `${id}?`,
    choices: ["am", "is", "are"],
    answerIndex: answer,
    explanation: "解析",
  };
}

const catalog: Catalog = {
  playlistUrl: "https://www.youtube.com/playlist?list=PLD6B222E02447DC07",
  units: [{ id: "day", title: "一天", source: "test" }],
  words: ["one", "two", "three", "four"].map((word) => ({
    id: word,
    unitId: "day",
    word,
    ipa: "/w/",
    posZh: "名詞",
    meaning: `${word} 的意思`,
    example: `I say ${word} today.`,
    exampleZh: "例句",
  })),
  points: [
    {
      id: "be",
      level: "A1",
      title: "am / is / are",
      titleZh: "be 動詞",
      examples: [{ en: "I am here.", zh: "我在這裡。" }],
      ruleZh: "規則",
      shortRuleZh: "短規則",
      reviewPrompt: "She ___ here.",
      reviewAnswer: "is",
      questions: [question("q1", 0), question("q2", 1), question("q3", 2)],
    },
  ],
  sounds: [
    {
      id: "ih",
      ipa: "/ɪ/",
      group: "short-vowel",
      groupZh: "短母音",
      nameZh: "短母音 /ɪ/",
      tipZh: "短而放鬆。",
      youtubeId: "TNFKG0yvDx4",
      examples: [{ word: "sit", ipa: "/sɪt/", meaning: "坐" }],
      sentence: "I sit.",
      sentenceZh: "我坐。",
    },
  ],
};

function blank(): AppData {
  return {
    meta: emptyMeta(),
    cards: [],
    mistakes: [],
    days: [],
    session: null,
    outputs: [],
  };
}

function finishOutputs(data: AppData): AppData {
  const session = data.session;
  if (!session) throw new Error("no session");
  return {
    ...data,
    session: {
      ...session,
      outputs: [
        { text: "I sit.", recordingId: null },
        { text: "", recordingId: "rec-2" },
        { text: "I am here.", recordingId: null },
      ],
    },
  };
}

describe("daily flow", () => {
  it("skips review on day one, learns a sound, and refuses more content after finishing", () => {
    let data = beginDay(blank(), today, catalog);
    expect(data.session?.type).toBe("pronunciation");
    expect(data.session?.phase).toBe("learn");
    data = rateNewSound(data, "again", catalog);
    expect(data.cards[0].due).toBe(addDays(today, 1));
    expect(data.cards[0].flagged).toBe(true);
    expect(data.mistakes).toHaveLength(1);
    expect(data.session?.phase).toBe("output");
    data = finishDay(finishOutputs(data));
    expect(data.session?.completed).toBe(true);
    expect(data.meta.streak).toBe(1);
    expect(data.meta.completedStudyDays).toBe(1);
    expect(homeModel(data, today).kind).toBe("done");
    expect(beginDay(data, today, catalog).session?.completed).toBe(true);
  });

  it("keeps today's type when calendar days are missed, then reviews the due sound", () => {
    let data = beginDay(blank(), today, catalog);
    data = finishDay(finishOutputs(rateNewSound(data, "again", catalog)));
    const later = "2026-12-20";
    expect(lessonTypeFor(data.meta.completedStudyDays)).toBe("vocab");
    expect(homeModel(data, later)).toMatchObject({ kind: "ready", type: "vocab", dueCount: 1, streak: 0 });
    data = beginDay(data, later, catalog);
    expect(data.session?.phase).toBe("review");
    expect(data.session?.reviewIds).toEqual(["ih"]);
    data = rateReview(data, "good", catalog);
    const sound = data.cards.find((card) => card.contentId === "ih");
    expect(sound?.due).toBe(addDays(later, 7));
    expect(sound?.flagged).toBe(false);
    expect(data.session?.phase).toBe("learn");
    expect(data.session?.learnIds).toEqual(["one", "two", "three", "four"]);
  });

  it("adds a wrong quiz answer to the mistake book and creates review cards due tomorrow", () => {
    let data = beginDay(blank(), today, catalog);
    data = finishDay(finishOutputs(rateNewSound(data, "good", catalog)));
    data = beginDay(data, addDays(today, 1), catalog);
    if (data.session?.phase === "review") data = rateReview(data, "good", catalog);
    data = openQuiz(data, catalog);
    expect(data.session?.quiz).toHaveLength(3);
    data = answerQuiz(data, 1);
    expect(data.mistakes.some((mistake) => mistake.source === "quiz")).toBe(true);
    expect(data.days.find((day) => day.date === addDays(today, 1))?.quizMisses).toHaveLength(1);
    data = continueQuiz(data);
    data = answerQuiz(data, 1);
    data = continueQuiz(data);
    data = answerQuiz(data, 2);
    data = continueQuiz(data);
    expect(data.session?.phase).toBe("output");
    const words = data.cards.filter((card) => card.type === "vocab");
    expect(words).toHaveLength(4);
    expect(words.every((card) => card.due === addDays(addDays(today, 1), 1))).toBe(true);
  });
});
