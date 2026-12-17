import { addDays } from "./date";
import type { Card, LessonType, Rating } from "./types";

/** First「記得」waits one week. Each later「記得」doubles that wait, up to this cap. */
export const MAX_GOOD_DAYS = 56;
export const FIRST_GOOD_DAYS = 7;

export const LESSON_CYCLE: LessonType[] = ["pronunciation", "vocab", "grammar"];

export function lessonTypeFor(completedStudyDays: number): LessonType {
  const index = ((completedStudyDays % LESSON_CYCLE.length) + LESSON_CYCLE.length) % LESSON_CYCLE.length;
  return LESSON_CYCLE[index];
}

export function freshCard(contentId: string, type: LessonType, today: string, due: string): Card {
  return {
    contentId,
    type,
    due,
    nextGoodDays: FIRST_GOOD_DAYS,
    introducedOn: today,
    lastRating: null,
    lastReviewed: null,
    flagged: false,
  };
}

/**
 * 忘了: tomorrow, and the growing「記得」interval starts over at one week.
 * 有點難: 3 days. The next「記得」interval stays where it was.
 * 記得: due after the current interval (one week the first time), then the interval doubles.
 */
export function rateCard(card: Card, rating: Rating, today: string): Card {
  if (rating === "again") {
    return {
      ...card,
      due: addDays(today, 1),
      nextGoodDays: FIRST_GOOD_DAYS,
      lastRating: rating,
      lastReviewed: today,
      flagged: card.type === "pronunciation" ? true : card.flagged,
    };
  }
  if (rating === "hard") {
    return {
      ...card,
      due: addDays(today, 3),
      lastRating: rating,
      lastReviewed: today,
    };
  }
  const interval = card.nextGoodDays > 0 ? card.nextGoodDays : FIRST_GOOD_DAYS;
  return {
    ...card,
    due: addDays(today, interval),
    nextGoodDays: Math.min(interval * 2, MAX_GOOD_DAYS),
    lastRating: rating,
    lastReviewed: today,
    flagged: card.type === "pronunciation" ? false : card.flagged,
  };
}

export function nextStreak(streak: number, lastCompletedDate: string | null, completedOn: string): number {
  if (!lastCompletedDate) return 1;
  if (lastCompletedDate === completedOn) return Math.max(streak, 1);
  if (lastCompletedDate === addDays(completedOn, -1)) return streak + 1;
  return 1;
}

export function displayedStreak(streak: number, lastCompletedDate: string | null, today: string): number {
  if (!lastCompletedDate) return 0;
  if (lastCompletedDate === today || lastCompletedDate === addDays(today, -1)) return streak;
  return 0;
}

export function dueCards(cards: Card[], today: string): Card[] {
  return cards.filter((card) => card.due <= today);
}

export function mixIds(ids: string[], seed: string): string[] {
  return seededOrder(ids, seed);
}

export function seededOrder<T>(items: T[], seed: string): T[] {
  let hash = 2166136261;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return items
    .map((item, index) => ({ item, key: Math.imul(hash ^ (index + 1), 2654435761) >>> 0 }))
    .sort((a, b) => a.key - b.key)
    .map((entry) => entry.item);
}
