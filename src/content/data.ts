import grammar from "../../content/grammar.json";
import pronunciation from "../../content/pronunciation.json";
import vocabulary from "../../content/vocabulary.json";
import type { Catalog } from "../domain/catalog";

export const catalog = {
  playlistUrl: pronunciation.playlistUrl,
  units: vocabulary.units,
  words: vocabulary.words,
  points: grammar.points,
  sounds: pronunciation.sounds,
} as Catalog;
