// Stars per exercise, stored only on this device. No accounts, no sync.
import type { ManoeuvreExercise } from "@/data/manoeuvres";

export const MANOEUVRES_STORAGE_KEY = "regatta.manoeuvres.v1";
export type Stars = Record<string, 0 | 1 | 2 | 3>;

interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }

/** Unknown, corrupt or future records read as no progress, never as a crash. */
export function parseProgress(raw: string | null, knownIds: readonly string[]): Stars {
  if (!raw) return {};
  try {
    const data = JSON.parse(raw) as unknown;
    if (!data || typeof data !== "object" || (data as { version?: unknown }).version !== 1) return {};
    const stars = (data as { stars?: unknown }).stars;
    if (!stars || typeof stars !== "object") return {};
    const out: Stars = {};
    for (const id of knownIds) {
      const value = (stars as Record<string, unknown>)[id];
      if (value === 1 || value === 2 || value === 3) out[id] = value;
    }
    return out;
  } catch {
    return {};
  }
}

export function readProgress(storage: StorageLike | null, knownIds: readonly string[]): Stars {
  try { return parseProgress(storage?.getItem(MANOEUVRES_STORAGE_KEY) ?? null, knownIds); } catch { return {}; }
}

/** How the learner likes the attempt shown, kept in the same row as the stars
 * (one row crosses into the app's storage, mobile manoeuvres-web-storage.ts). */
export interface ViewPrefs {
  /** The prediction line (predict.ts): on unless switched off. */
  prediction: boolean;
  /** The ghost of the best attempt (replay.ts): on unless switched off. */
  ghost: boolean;
}
export const DEFAULT_VIEW: ViewPrefs = { prediction: true, ghost: true };

function storedRow(storage: StorageLike | null): Record<string, unknown> | null {
  try {
    const data = JSON.parse(storage?.getItem(MANOEUVRES_STORAGE_KEY) ?? "null") as unknown;
    return data && typeof data === "object" && !Array.isArray(data) && (data as { version?: unknown }).version === 1 ? data as Record<string, unknown> : null;
  } catch { return null; }
}

const viewOf = (row: Record<string, unknown> | null): ViewPrefs | null => {
  const view = row?.view as Partial<Record<keyof ViewPrefs, unknown>> | undefined;
  if (!view || typeof view !== "object") return null;
  const pick = (key: keyof ViewPrefs) => typeof view[key] === "boolean" ? view[key] as boolean : DEFAULT_VIEW[key];
  return { prediction: pick("prediction"), ghost: pick("ghost") };
};

export function readView(storage: StorageLike | null): ViewPrefs {
  return viewOf(storedRow(storage)) ?? DEFAULT_VIEW;
}

/** Stores the view choice next to the stars, which stay as stored. False if the write failed. */
export function writeView(storage: StorageLike | null, view: ViewPrefs): boolean {
  const row = storedRow(storage);
  const stars = row?.stars && typeof row.stars === "object" && !Array.isArray(row.stars) ? row.stars : {};
  try {
    storage?.setItem(MANOEUVRES_STORAGE_KEY, JSON.stringify({ version: 1, stars, view: { prediction: view.prediction, ghost: view.ghost } }));
    return true;
  } catch {
    return false;
  }
}

/** Keeps the best result (and the stored view choice). Returns the stored stars, or null if the write failed. */
export function recordStars(storage: StorageLike | null, current: Stars, id: string, stars: 0 | 1 | 2 | 3): Stars | null {
  const best = Math.max(current[id] ?? 0, stars) as 0 | 1 | 2 | 3;
  const next = { ...current, ...(best > 0 ? { [id]: best } : {}) };
  const view = viewOf(storedRow(storage));
  try {
    storage?.setItem(MANOEUVRES_STORAGE_KEY, JSON.stringify(view ? { version: 1, stars: next, view } : { version: 1, stars: next }));
    return next;
  } catch {
    return null;
  }
}

/** The first exercise of each track is open; the next opens with at least one star on the previous. */
export function isUnlocked(exercises: readonly ManoeuvreExercise[], stars: Stars, id: string): boolean {
  const exercise = exercises.find(e => e.id === id);
  if (!exercise) return false;
  const track = exercises.filter(e => e.track === exercise.track);
  const index = track.findIndex(e => e.id === id);
  return index === 0 || (stars[track[index - 1].id] ?? 0) >= 1;
}

export function nextExercise(exercises: readonly ManoeuvreExercise[], id: string): ManoeuvreExercise | undefined {
  const exercise = exercises.find(e => e.id === id);
  if (!exercise) return undefined;
  const track = exercises.filter(e => e.track === exercise.track);
  return track[track.findIndex(e => e.id === id) + 1];
}
