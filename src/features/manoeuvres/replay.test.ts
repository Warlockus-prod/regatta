import { describe, expect, it } from "vitest";
import { MANOEUVRES, manoeuvreById, type ManoeuvreExercise } from "@/data/manoeuvres";
import { angleDiff } from "@/lib/harbour-physics";
import { createRun, scoreRun, stepRun, stepSeconds, type RunInput, type RunState } from "./runner";
import { GHOST_KEY_PREFIX, GHOST_MAX_CHARS, GHOST_MAX_SECONDS, GHOST_MODEL, ghostFrom, ghostPoseAt, isBetter, keepBest, parseGhost, readGhost, replayAt, TRACE_EVERY, type Ghost } from "./replay";

// Contract (owner decision 2026-12-01): the replay shows the attempt as it
// happened, and the ghost of the best attempt is where that attempt was at the
// same moment of a new one. A better attempt (more stars, or as many in less
// time) replaces the ghost; a ghost from an older model is not shown.

/** An attempt kept the way the Play loop keeps it: the start, every TRACE_EVERY steps, and the finish. */
function attempt(e: ManoeuvreExercise, pilot: (run: RunState) => RunInput) {
  let run = createRun(e);
  const every: RunState[] = [run], kept: RunState[] = [run];
  for (let i = 1; run.status === "running" && i < 1e5; i++) {
    run = stepRun(e, run, pilot(run));
    every.push(run);
    if (i % TRACE_EVERY === 0 || run.status !== "running") kept.push(run);
  }
  return { every, kept, run };
}
const alongside = manoeuvreById("alongside-onshore")!;
const helm = (run: RunState, heading: number) => Math.max(-1, Math.min(1, angleDiff(heading, run.pose.heading) / 15 - run.harbour.r * 180 / Math.PI * 0.5));
/** Slow ahead along the pontoon, then a stop with full astern: the skipper's way in (runner.test.ts). */
function skipper(run: RunState): RunInput {
  const ahead = (alongside.target as { x: number }).x - run.pose.x;
  if (ahead > 28) return { helm: helm(run, 90 - Math.max(-12, Math.min(12, (-8.5 - run.pose.y) * 4))), throttle: 0.4, sheets: "trim" };
  if (ahead > 1.5 && run.speedKn > 0.15) return { helm: helm(run, 80 - Math.max(-12, Math.min(12, (-5.5 - run.pose.y) * 4))), throttle: 0, sheets: "trim" };
  if (run.speedKn > 0.15) return { helm: 0, throttle: -1, sheets: "trim" };
  return { helm: 0, throttle: 0, sheets: "trim" };
}
const memory = () => {
  const store = new Map<string, string>();
  return { store, storage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } } };
};

describe("replay of an attempt", () => {
  it("shows the attempt as it happened, smoothly between the kept states, and stops at the finish", () => {
    const { every, kept, run } = attempt(alongside, skipper);
    for (const state of kept) expect(replayAt(kept, state.t)).toBe(state);
    // Between kept states the pose is within a few centimetres of the real one.
    for (let i = 1; i < every.length; i += 7) {
      const real = every[i], shown = replayAt(kept, real.t);
      expect(Math.hypot(shown.pose.x - real.pose.x, shown.pose.y - real.pose.y)).toBeLessThan(0.02);
      expect(Math.abs(angleDiff(shown.pose.heading, real.pose.heading))).toBeLessThan(0.1);
    }
    expect(replayAt(kept, run.t + 10)).toBe(run);
    expect(replayAt(kept, -1)).toBe(kept[0]);
  });
});

describe("ghost of the best attempt", () => {
  it("is where the best attempt was at the same moment, and waits at its finish", () => {
    const { every, kept, run } = attempt(alongside, skipper);
    const score = scoreRun(alongside, run);
    expect(score.stars).toBeGreaterThan(0);
    const ghost = ghostFrom(kept, score.stars as 1 | 2 | 3);
    expect(ghost.time).toBeCloseTo(run.t, 2);
    for (let i = 0; i < every.length; i += 11) {
      const real = every[i].pose, g = ghostPoseAt(ghost, every[i].t);
      expect(Math.hypot(g.x - real.x, g.y - real.y)).toBeLessThan(0.15);
      expect(Math.abs(angleDiff(g.heading, real.heading))).toBeLessThan(1);
    }
    const after = ghostPoseAt(ghost, run.t + 30);
    expect(Math.hypot(after.x - run.pose.x, after.y - run.pose.y)).toBeLessThan(0.1);
  });

  it("keeps the longest attempt whole, in a stored row well under its cap", () => {
    for (const ex of MANOEUVRES) expect(ex.criteria.timeLimit).toBeLessThanOrEqual(GHOST_MAX_SECONDS);
    const e = MANOEUVRES.reduce((a, b) => b.criteria.timeLimit > a.criteria.timeLimit ? b : a);
    const { kept, run } = attempt(e, () => ({ helm: 0.2, throttle: 0, sheets: "trim" }));
    expect(run.t).toBeGreaterThanOrEqual(e.criteria.timeLimit);
    const ghost = ghostFrom(kept, 1), text = JSON.stringify(ghost);
    // A finish comes no later than the time limit, so a ghost is never cut short.
    expect(ghost.time).toBeGreaterThanOrEqual(e.criteria.timeLimit);
    expect(text.length).toBeLessThan(GHOST_MAX_CHARS / 2);
    expect(parseGhost(text)).not.toBeNull();
  });

  it("is replaced only by a better attempt, and an old model's ghost is dropped", () => {
    const { store, storage } = memory();
    const base: Ghost = { version: 1, model: GHOST_MODEL, stars: 2, time: 80, dt: 0.2, track: [0, 0, 0, 10, 0, 900] };
    expect(readGhost(storage, "x")).toBeNull();
    expect(keepBest(storage, "x", base)).toEqual(base);
    expect(keepBest(storage, "x", { ...base, time: 90 })).toEqual(base);
    expect(keepBest(storage, "x", { ...base, stars: 1, time: 40 })).toEqual(base);
    expect(keepBest(storage, "x", { ...base, time: 70 }).time).toBe(70);
    expect(keepBest(storage, "x", { ...base, stars: 3, time: 120 }).stars).toBe(3);
    expect(readGhost(storage, "x")!.stars).toBe(3);
    expect(store.has(GHOST_KEY_PREFIX + "x")).toBe(true);
    expect(isBetter({ stars: 3, time: 100 }, null)).toBe(true);
    store.set(GHOST_KEY_PREFIX + "y", JSON.stringify({ ...base, model: GHOST_MODEL - 1 }));
    expect(readGhost(storage, "y")).toBeNull();
    for (const bad of ["{nope", JSON.stringify({ ...base, track: [1, 2] }), JSON.stringify({ ...base, track: [0, 0, 0.5, 1, 1, 1] }),
      JSON.stringify({ ...base, stars: 0 }), JSON.stringify({ ...base, time: 1e6 }), JSON.stringify({ ...base, dt: 0.1 })]) expect(parseGhost(bad)).toBeNull();
    // A full or private storage keeps the new best for this visit.
    expect(keepBest({ getItem: () => null, setItem: () => { throw new Error("full"); } }, "z", base)).toEqual(base);
  });

  it("is recorded on the attempt's own clock", () => {
    expect(TRACE_EVERY * stepSeconds(alongside)).toBeCloseTo(0.05, 6);
  });
});
