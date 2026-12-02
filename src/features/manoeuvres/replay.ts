// Replays and the ghost of the best attempt (owner decision 2026-12-01).
//
// The replay plays back the attempt just finished: the Play loop keeps the
// attempt's own states (a state every TRACE_EVERY fixed steps), so the view is
// exactly what happened, sails and rudder included, and the pose is
// interpolated between them for a smooth picture.
//
// The ghost is the best successful attempt on this device, kept as a pose
// track (every GHOST_SAMPLE_SECONDS), not as the inputs: a track stays true
// when the model is recalibrated, inputs would replay into a different path.
// A ghost recorded on an older model (GHOST_MODEL) is dropped. Pure, no React.
import { angleDiff, compass, type Pose } from "@/lib/harbour-physics";
import type { RunState } from "./runner";

/** The replay keeps a state every this many fixed steps (20 per second). */
export const TRACE_EVERY = 3;
/** One ghost pose every this many seconds. */
export const GHOST_SAMPLE_SECONDS = 0.2;
/** Bumped when the harbour model changes enough that an old best attempt means nothing (1: ADR-0024). */
export const GHOST_MODEL = 1;
/** Longest attempt a ghost keeps, s: the longest time limit (600 s, the windward course; a test holds every limit to it). */
export const GHOST_MAX_SECONDS = 600;
/** Largest stored ghost, characters: a 600 s track with room to spare (the app bridge checks the same). */
export const GHOST_MAX_CHARS = 128 * 1024;
export const GHOST_KEY_PREFIX = "regatta.manoeuvres.ghost.v1.";

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerpHeading = (a: number, b: number, k: number) => compass(a + angleDiff(b, a) * k);

/** The attempt at time t of its replay: the kept state just before t, its pose moved on toward the next one. */
export function replayAt(states: readonly RunState[], t: number): RunState {
  if (!states.length) throw new Error("empty trace");
  if (t <= states[0].t) return states[0];
  const last = states[states.length - 1];
  if (t >= last.t) return last;
  let lo = 0, hi = states.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (states[mid].t <= t) lo = mid; else hi = mid;
  }
  const a = states[lo], b = states[hi], k = (t - a.t) / (b.t - a.t || 1);
  if (k === 0) return a;
  return { ...a, t, pose: { x: lerp(a.pose.x, b.pose.x, k), y: lerp(a.pose.y, b.pose.y, k), heading: lerpHeading(a.pose.heading, b.pose.heading, k) },
    speedKn: lerp(a.speedKn, b.speedKn, k) };
}

/** The best attempt as stored: a flat track of x and y in decimetres and the heading in tenths of a degree. */
export interface Ghost {
  version: 1;
  model: number;
  stars: 1 | 2 | 3;
  /** Time of the attempt, s. */
  time: number;
  /** Seconds between poses. */
  dt: number;
  track: number[];
}

/** The ghost of a finished attempt from its kept states. */
export function ghostFrom(states: readonly RunState[], stars: 1 | 2 | 3): Ghost {
  const end = Math.min(states[states.length - 1].t, GHOST_MAX_SECONDS), track: number[] = [];
  // Evenly spaced poses; the last one is at or just past the finish, where the boat stays.
  for (let i = 0, n = Math.max(1, Math.ceil(end / GHOST_SAMPLE_SECONDS - 1e-9)); i <= n; i++) {
    const p = replayAt(states, i * GHOST_SAMPLE_SECONDS).pose;
    track.push(Math.round(p.x * 10), Math.round(p.y * 10), Math.round(compass(p.heading) * 10) % 3600);
  }
  return { version: 1, model: GHOST_MODEL, stars, time: Math.round(end * 100) / 100, dt: GHOST_SAMPLE_SECONDS, track };
}

/** Where the ghost is at time t of an attempt; it waits at its finish once it is there. */
export function ghostPoseAt(ghost: Ghost, t: number): Pose {
  const n = ghost.track.length / 3, f = Math.max(0, Math.min(n - 1, t / ghost.dt));
  const i = Math.min(n - 2, Math.floor(f)), k = n < 2 ? 0 : f - i;
  const at = (j: number): Pose => ({ x: ghost.track[3 * j] / 10, y: ghost.track[3 * j + 1] / 10, heading: ghost.track[3 * j + 2] / 10 });
  if (n < 2) return at(0);
  const a = at(i), b = at(i + 1);
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), heading: lerpHeading(a.heading, b.heading, k) };
}

/** More stars, or as many stars in less time. */
export function isBetter(next: Pick<Ghost, "stars" | "time">, best: Ghost | null): boolean {
  return !best || next.stars > best.stars || (next.stars === best.stars && next.time < best.time);
}

/** A stored ghost, or null for anything unknown, corrupt, too big or from an older model. */
export function parseGhost(raw: string | null): Ghost | null {
  if (!raw || raw.length > GHOST_MAX_CHARS) return null;
  try {
    const g = JSON.parse(raw) as Partial<Ghost>;
    if (!g || g.version !== 1 || g.model !== GHOST_MODEL || (g.stars !== 1 && g.stars !== 2 && g.stars !== 3)) return null;
    if (typeof g.time !== "number" || !(g.time > 0) || g.time > GHOST_MAX_SECONDS || g.dt !== GHOST_SAMPLE_SECONDS) return null;
    const track = g.track;
    if (!Array.isArray(track) || track.length < 6 || track.length % 3 !== 0 || track.length > 3 * (GHOST_MAX_SECONDS / GHOST_SAMPLE_SECONDS + 2)) return null;
    if (!track.every(v => Number.isInteger(v) && Math.abs(v) <= 100000)) return null;
    return { version: 1, model: g.model, stars: g.stars, time: g.time, dt: g.dt, track };
  } catch { return null; }
}

interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }

export function readGhost(storage: StorageLike | null, id: string): Ghost | null {
  try { return parseGhost(storage?.getItem(GHOST_KEY_PREFIX + id) ?? null); } catch { return null; }
}

/** Keeps the ghost if it beats the stored one. Returns the best ghost now stored (or the new one if the write failed). */
export function keepBest(storage: StorageLike | null, id: string, ghost: Ghost): Ghost {
  const best = readGhost(storage, id);
  if (!isBetter(ghost, best)) return best!;
  try { storage?.setItem(GHOST_KEY_PREFIX + id, JSON.stringify(ghost)); } catch { /* full or private mode: kept for this visit only */ }
  return ghost;
}
