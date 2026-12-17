import type { Catalog, Word } from "./catalog";
import type { Card, LessonType } from "./types";

export function learnedIds(cards: Card[], type: LessonType): Set<string> {
  return new Set(cards.filter((card) => card.type === type).map((card) => card.contentId));
}

export function nextVocabWords(words: Word[], learned: Set<string>): Word[] {
  const pending = words.filter((word) => !learned.has(word.id));
  if (pending.length === 0) return [];
  const unitId = pending[0].unitId;
  const inUnit = pending.filter((word) => word.unitId === unitId);
  if (inUnit.length <= 5) return inUnit;
  return inUnit.slice(0, 4);
}

export function weakestIds(ids: string[], cards: Card[], count: number): string[] {
  const byId = new Map(cards.map((card) => [card.contentId, card]));
  return [...ids]
    .sort((a, b) => compareCards(byId.get(a), byId.get(b)))
    .slice(0, count);
}

function compareCards(a: Card | undefined, b: Card | undefined): number {
  const flagA = a?.flagged ? 0 : 1;
  const flagB = b?.flagged ? 0 : 1;
  if (flagA !== flagB) return flagA - flagB;
  const dueA = a?.due ?? "0000-00-00";
  const dueB = b?.due ?? "0000-00-00";
  if (dueA !== dueB) return dueA < dueB ? -1 : 1;
  return (a?.nextGoodDays ?? 99) - (b?.nextGoodDays ?? 99);
}

export function selectLesson(
  catalog: Catalog,
  cards: Card[],
  type: LessonType,
): { ids: string[]; recycled: boolean } {
  const learned = learnedIds(cards, type);
  if (type === "vocab") {
    const fresh = nextVocabWords(catalog.words, learned);
    if (fresh.length > 0) return { ids: fresh.map((word) => word.id), recycled: false };
    return { ids: weakestIds(catalog.words.map((word) => word.id), cards, 4), recycled: true };
  }
  if (type === "grammar") {
    const fresh = catalog.points.find((point) => !learned.has(point.id));
    if (fresh) return { ids: [fresh.id], recycled: false };
    return { ids: weakestIds(catalog.points.map((point) => point.id), cards, 1), recycled: true };
  }
  const fresh = catalog.sounds.find((sound) => !learned.has(sound.id));
  if (fresh) return { ids: [fresh.id], recycled: false };
  return { ids: weakestIds(catalog.sounds.map((sound) => sound.id), cards, 1), recycled: true };
}
