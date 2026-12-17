import { describe, expect, it } from "vitest";
import { formalWeek, renderWeeklyReview } from "../src/domain/weekly";
import { emptyMeta, type AppData } from "../src/domain/types";
import { catalog } from "../src/content/data";

describe("weekly review", () => {
  it("uses the current week on Sunday and the previous week on other days", () => {
    expect(formalWeek("2026-12-13")).toMatchObject({ start: "2026-12-07", end: "2026-12-13", title: "本週回顧" });
    expect(formalWeek("2026-12-17")).toMatchObject({ start: "2026-12-07", end: "2026-12-13", title: "上週回顧" });
  });

  it("writes a plain-text review a tutor can copy", () => {
    const data: AppData = {
      meta: { ...emptyMeta(), streak: 2, completedStudyDays: 2 },
      cards: [],
      mistakes: [],
      outputs: [{ id: "2026-12-08:0", date: "2026-12-08", index: 0, text: "I wake up at seven.", recordingId: null, type: "vocab" }],
      session: null,
      days: [
        {
          date: "2026-12-08",
          type: "vocab",
          learnedIds: ["wake-up"],
          practicedIds: [],
          recycled: false,
          ratings: [{ contentId: "ih", type: "pronunciation", rating: "again" }],
          quizMisses: [
            {
              contentId: "be-present",
              type: "grammar",
              prompt: "She ___ at home.",
              wrong: "are",
              correct: "is",
              explanation: "she 用 is。",
            },
          ],
          flaggedSoundIds: ["ih"],
          outputIds: ["2026-12-08:0"],
          completed: true,
        },
      ],
    };
    const text = renderWeeklyReview(data, catalog, "2026-12-13");
    expect(text).toContain("本週回顧");
    expect(text).toContain("Cervan");
    expect(text).toContain("wake up");
    expect(text).toContain("/ɪ/");
    expect(text).toContain("she 用 is");
    expect(text).toContain("I wake up at seven.");
    expect(text).not.toContain("**");
  });
});
