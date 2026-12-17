import { deleteDB, openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { AppData, Card, DayLog, Meta, Mistake, OutputRecord, Session } from "../domain/types";
import { emptyMeta } from "../domain/types";

export interface StoredRecording {
  id: string;
  mime: string;
  createdAt: string;
  blob: Blob;
}

interface CervanDB extends DBSchema {
  kv: { key: string; value: Meta | Session };
  cards: { key: string; value: Card };
  mistakes: { key: string; value: Mistake };
  days: { key: string; value: DayLog };
  outputs: { key: string; value: OutputRecord };
  recordings: { key: string; value: StoredRecording };
}

const DB_NAME = "cervan-daily-english";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<CervanDB>> | null = null;

function open(): Promise<IDBPDatabase<CervanDB>> {
  if (!dbPromise) {
    dbPromise = openDB<CervanDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore("kv");
        db.createObjectStore("cards", { keyPath: "contentId" });
        db.createObjectStore("mistakes", { keyPath: "id" });
        db.createObjectStore("days", { keyPath: "date" });
        db.createObjectStore("outputs", { keyPath: "id" });
        db.createObjectStore("recordings", { keyPath: "id" });
      },
    });
  }
  return dbPromise;
}

export function emptyData(): AppData {
  return {
    meta: emptyMeta(),
    cards: [],
    mistakes: [],
    days: [],
    session: null,
    outputs: [],
  };
}

export async function loadData(): Promise<AppData> {
  const db = await open();
  const meta = (await db.get("kv", "meta")) as Meta | undefined;
  const session = (await db.get("kv", "session")) as Session | undefined;
  const [cards, mistakes, days, outputs] = await Promise.all([
    db.getAll("cards"),
    db.getAll("mistakes"),
    db.getAll("days"),
    db.getAll("outputs"),
  ]);
  return {
    meta: meta ?? emptyMeta(),
    session: session ?? null,
    cards,
    mistakes,
    days,
    outputs,
  };
}

export async function persistData(data: AppData): Promise<void> {
  const db = await open();
  const tx = db.transaction(["kv", "cards", "mistakes", "days", "outputs"], "readwrite");
  await tx.objectStore("kv").put(data.meta, "meta");
  if (data.session) await tx.objectStore("kv").put(data.session, "session");
  else await tx.objectStore("kv").delete("session");
  await rewrite(tx.objectStore("cards"), data.cards);
  await rewrite(tx.objectStore("mistakes"), data.mistakes);
  await rewrite(tx.objectStore("days"), data.days);
  await rewrite(tx.objectStore("outputs"), data.outputs);
  await tx.done;
}

async function rewrite(store: { clear(): Promise<unknown>; put(value: never): Promise<unknown> }, items: unknown[]): Promise<void> {
  await store.clear();
  for (const item of items) await store.put(item as never);
}

export async function saveRecording(id: string, blob: Blob, mime: string): Promise<void> {
  const db = await open();
  await db.put("recordings", { id, blob, mime, createdAt: new Date().toISOString() });
}

export async function loadRecording(id: string): Promise<StoredRecording | undefined> {
  const db = await open();
  return db.get("recordings", id);
}

export async function wipeData(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
  await deleteDB(DB_NAME);
}
