// The prediction line (owner decision 2026-12-01: on by default, can be
// switched off). Where the yacht goes in the next few seconds if the wheel,
// the lever and the sheets stay as they are now: the same harbour model and the
// same fixed step as the attempt itself (runner.ts advanceRun), run ahead on a
// copy. Pure, no React. The Play loop works on it a few steps each frame and
// starts a new look-ahead once one is done; both views draw the last finished
// one.
import { KNOT, type Pose, type Vec2 } from "@/lib/harbour-physics";
import type { ManoeuvreExercise } from "@/data/manoeuvres";
import { advanceRun, stepSeconds, type RunInput, type RunState } from "./runner";

/** How far ahead the line looks, s: at docking speed about a boat length. */
export const PREDICT_SECONDS = 12;
/** One point of the line every this many seconds of simulated time. */
export const PREDICT_SAMPLE_SECONDS = 0.25;

export interface Prediction {
  /** Centre of the hull from the start on, one point per sample, the last one at `end`. */
  points: Vec2[];
  /** Where the hull is when the line ends: at the horizon or at the first hit. */
  end: Pose;
  /** Simulated seconds the line covers. */
  seconds: number;
  /** The first touch on the way that the score would count as a hit (scoreRun), or null. */
  hit: { obstacleId: string } | null;
}

/** A look-ahead in progress: worked on a few steps at a time so no frame waits for it. */
export interface PredictionJob {
  readonly exercise: ManoeuvreExercise;
  readonly input: RunInput;
  readonly steps: number;
  readonly every: number;
  state: RunState;
  n: number;
  points: Vec2[];
  hit: Prediction["hit"];
  done: boolean;
}

/** Start looking ahead from this moment with the controls as they are. */
export function startPrediction(exercise: ManoeuvreExercise, run: RunState, input: RunInput, horizon = PREDICT_SECONDS): PredictionJob {
  const dt = stepSeconds(exercise);
  return {
    exercise, input: { ...input }, steps: Math.round(horizon / dt), every: Math.max(1, Math.round(PREDICT_SAMPLE_SECONDS / dt)),
    state: run, n: 0, points: [[run.pose.x, run.pose.y]], hit: null, done: false,
  };
}

/**
 * Advance the look-ahead by at most `maxSteps` fixed steps. Returns the line
 * once it reaches the horizon or the first hit (a neighbour's hull, the
 * pontoon too fast: past it the contact springs, not the helmsman, would
 * decide the track); null while it is still under way. A gentle touch the
 * exercise allows (fenders on the pontoon, the buoy) is part of the line.
 */
export function continuePrediction(job: PredictionJob, maxSteps: number): Prediction | null {
  const { exercise, input } = job, { allowed, gentleKn } = exercise.criteria;
  for (let k = 0; k < maxSteps && !job.done; k++) {
    const seen = job.state.harbour.contacts.length;
    job.state = advanceRun(exercise, job.state, input);
    job.n++;
    const hit = job.state.harbour.contacts.slice(seen).find(c => !allowed.includes(c.obstacleId) || c.speed / KNOT > gentleKn);
    if (hit) { job.hit = { obstacleId: hit.obstacleId }; job.done = true; }
    else if (job.n % job.every === 0) job.points.push([job.state.pose.x, job.state.pose.y]);
    if (job.n >= job.steps) job.done = true;
  }
  if (!job.done) return null;
  const end = job.state.pose, last = job.points[job.points.length - 1];
  const points = last[0] === end.x && last[1] === end.y ? job.points : [...job.points, [end.x, end.y] as Vec2];
  return { points, end, seconds: job.n * stepSeconds(exercise), hit: job.hit };
}

/** The whole look-ahead at once (tests, and hosts that can afford it). */
export function predict(exercise: ManoeuvreExercise, run: RunState, input: RunInput, horizon = PREDICT_SECONDS): Prediction {
  return continuePrediction(startPrediction(exercise, run, input, horizon), Infinity)!;
}
