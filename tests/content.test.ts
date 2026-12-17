import { describe, expect, it } from "vitest";
import { catalog } from "../src/content/data";
import { exampleContains, gapExample } from "../src/domain/quiz";
import { buildVocabQuiz } from "../src/domain/quiz";

const banned = [/\bmovie\b/i, /\bapartment\b/i, /\belevator\b/i, /\bsoccer\b/i, /\bgotten\b/i, /\bgray\b/i, /\bcolor\b/i, /\bfavorite\b/i, /\bpants\b/i, /on the weekend/i];

function englishBits(): string[] {
  return [
    ...catalog.sounds.flatMap((sound) => [sound.sentence, ...sound.examples.map((example) => example.word)]),
    ...catalog.words.map((word) => word.example),
    ...catalog.points.flatMap((point) => [
      ...point.examples.map((example) => example.en),
      point.reviewPrompt,
      point.reviewAnswer,
      ...point.questions.flatMap((question) => [question.prompt, ...question.choices]),
    ]),
  ];
}

describe("seed content", () => {
  it("has the full BBC sound set, with a video and three examples each", () => {
    expect(catalog.sounds).toHaveLength(44);
    expect(new Set(catalog.sounds.map((sound) => sound.ipa)).size).toBe(44);
    expect(new Set(catalog.sounds.map((sound) => sound.youtubeId)).size).toBe(44);
    expect(catalog.playlistUrl).toContain("PLD6B222E02447DC07");
    for (const sound of catalog.sounds) {
      expect(sound.youtubeId).toMatch(/^[\w-]{11}$/);
      expect(sound.tipZh.length).toBeGreaterThan(20);
      expect(sound.examples).toHaveLength(3);
      expect(sound.sentence.length).toBeGreaterThan(0);
    }
  });

  it("groups vocabulary into units of 3 to 5 words and keeps each example grammatical enough to contain the word", () => {
    expect(catalog.words.length).toBeGreaterThanOrEqual(60);
    for (const unit of catalog.units) {
      const words = catalog.words.filter((word) => word.unitId === unit.id);
      expect(words.length).toBeGreaterThanOrEqual(3);
      expect(words.length).toBeLessThanOrEqual(5);
    }
    for (const word of catalog.words) {
      expect(exampleContains(word.example, word.word)).toBe(true);
      expect(word.meaning.length).toBeGreaterThan(0);
      expect(word.ipa.startsWith("/")).toBe(true);
    }
  });

  it("gives every grammar point three checked questions and a Chinese rule", () => {
    expect(catalog.points.length).toBeGreaterThanOrEqual(16);
    expect(catalog.points[0].title).toBe("am / is / are");
    expect(catalog.points[0].questions[0].choices[catalog.points[0].questions[0].answerIndex]).toBe("am");
    for (const point of catalog.points) {
      expect(point.examples).toHaveLength(3);
      expect(point.ruleZh.length).toBeGreaterThan(20);
      expect(point.questions).toHaveLength(3);
      for (const question of point.questions) {
        expect(question.answerIndex).toBeGreaterThanOrEqual(0);
        expect(question.answerIndex).toBeLessThan(question.choices.length);
        expect(question.explanation.length).toBeGreaterThan(4);
        expect(question.contentId).toBe(point.id);
      }
      const slots = new Set(point.questions.map((question) => question.answerIndex));
      expect(slots.size).toBeGreaterThan(1);
    }
  });

  it("uses British wording in the seeded English", () => {
    const blob = englishBits().join("\n");
    for (const pattern of banned) expect(blob).not.toMatch(pattern);
    expect(blob).toMatch(/at the weekend/);
    expect(blob).toMatch(/\bflat\b/);
    expect(blob).toMatch(/\bfilm\b/);
  });

  it("builds a stable three-question vocabulary quiz", () => {
    const words = catalog.words.slice(0, 4);
    const first = buildVocabQuiz(words);
    const second = buildVocabQuiz(words);
    expect(first.map((question) => question.answerIndex)).toEqual(second.map((question) => question.answerIndex));
    expect(first).toHaveLength(3);
    const gap = first[2];
    expect(gap.prompt).toContain("_____");
    expect(exampleContains(gapExample(words[2].example, words[2].word), words[2].word)).toBe(false);
    expect(gap.choices[gap.answerIndex]).toBe(words[2].word);
  });
});
