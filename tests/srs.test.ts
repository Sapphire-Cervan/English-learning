import { describe, expect, it } from "vitest";
import { addDays } from "../src/domain/date";
import { displayedStreak, freshCard, lessonTypeFor, nextStreak, rateCard } from "../src/domain/srs";

const today = "2026-12-17";

describe("spaced repetition", () => {
  it("schedules 忘了 for tomorrow and resets the growing interval", () => {
    const card = rateCard(freshCard("wake-up", "vocab", today, today), "good", today);
    const forgotten = rateCard(card, "again", card.due);
    expect(forgotten.due).toBe(addDays(card.due, 1));
    expect(forgotten.nextGoodDays).toBe(7);
    expect(forgotten.flagged).toBe(false);
  });

  it("schedules 有點難 in 3 days without growing the remember interval", () => {
    const card = freshCard("wake-up", "vocab", today, today);
    const hard = rateCard({ ...card, nextGoodDays: 14 }, "hard", today);
    expect(hard.due).toBe(addDays(today, 3));
    expect(hard.nextGoodDays).toBe(14);
  });

  it("gives the first 記得 one week, then doubles later remembers", () => {
    const first = rateCard(freshCard("wake-up", "vocab", today, today), "good", today);
    expect(first.due).toBe(addDays(today, 7));
    expect(first.nextGoodDays).toBe(14);
    const second = rateCard(first, "good", first.due);
    expect(second.due).toBe(addDays(first.due, 14));
    expect(second.nextGoodDays).toBe(28);
  });

  it("flags a pronunciation card only when it was not close", () => {
    const sound = freshCard("ih", "pronunciation", today, today);
    expect(rateCard(sound, "again", today).flagged).toBe(true);
    expect(rateCard(sound, "good", today).flagged).toBe(false);
  });

  it("caps the remember interval at 56 days", () => {
    let card = freshCard("wake-up", "vocab", today, today);
    card = { ...card, nextGoodDays: 56 };
    const next = rateCard(card, "good", today);
    expect(next.due).toBe(addDays(today, 56));
    expect(next.nextGoodDays).toBe(56);
  });
});

describe("rotation and streak", () => {
  it("rotates pronunciation, vocabulary, grammar per completed study day", () => {
    expect(lessonTypeFor(0)).toBe("pronunciation");
    expect(lessonTypeFor(1)).toBe("vocab");
    expect(lessonTypeFor(2)).toBe("grammar");
    expect(lessonTypeFor(3)).toBe("pronunciation");
  });

  it("does not use the calendar, so a missed day cannot skip a type", () => {
    expect(lessonTypeFor(1)).toBe("vocab");
    expect(lessonTypeFor(1)).toBe("vocab");
  });

  it("breaks the streak when a day is missed and continues it on the next day", () => {
    expect(nextStreak(0, null, today)).toBe(1);
    expect(nextStreak(3, "2026-12-16", today)).toBe(4);
    expect(nextStreak(3, "2026-12-10", today)).toBe(1);
    expect(displayedStreak(4, today, today)).toBe(4);
    expect(displayedStreak(4, "2026-12-16", today)).toBe(4);
    expect(displayedStreak(4, "2026-12-10", today)).toBe(0);
  });
});
