// One attempt at a manoeuvre: physics step, goal check and score. Pure, no React.
// Every exercise runs on the harbour model (src/lib/harbour-physics). Under
// sail the hull carries the trainer's sails (ADR-0024) and a crew keeps them
// trimmed for drive, the way the sailing trainer's crew does.

import {
  angleDiff, ccw, clearance, createHarbourState, HARBOUR_STEP_SECONDS, hullWorld, insideConvex, KNOT, OUR_YACHT, releaseLine,
  sailBoatState, sailParams, speedKnots, stepHarbour, toWorld, type ContactEvent, type HarbourState, type HarbourWorld, type Pose, type Vec2,
} from "@/lib/harbour-physics";
import { trimForDrive, type Controls } from "@/lib/sailing-physics";
import { engineTrimFromEase } from "@/features/sailing-lab/runtime/trim-controls";
import type { ManoeuvreExercise, SceneObstacle } from "@/data/manoeuvres";
import { gateEnds, legPoint, rayCrossing, roundingRay, roundingTurn, segmentsCross } from "./course";

export interface RunInput {
  /** Wheel in [-1, 1], positive to starboard. */
  helm: number;
  /** Lever in [-1, 1]; ignored under sail. */
  throttle: number;
  /**
   * Under sail: "trim" keeps both sheets trimmed for drive (auto trim), "ease"
   * lets them right out to lose speed, "manual" holds the learner's own sheet
   * settings from the wheels or sliders (`mainEase`, `jibEase`).
   */
  sheets: "trim" | "ease" | "manual";
  /** Manual sheets: 0 = sheeted in, 1 = fully eased, as on the trainer's sheet wheels. */
  mainEase?: number;
  jibEase?: number;
}

/** The sheet settings the sails hold now, as the trainer's wheels show them (0 = in, 1 = eased). */
export function sheetEases(run: RunState): { main: number; jib: number } | null {
  if (!run.sail) return null;
  const { trim } = run.sail;
  return { main: Math.min(1, Math.max(0, 1 - trim.mainSheet)), jib: Math.min(1, Math.max(0, 1 - trim.jibSheet)) };
}

/** The crew under sail: the sheets they hold and when they next retrim. */
interface SailCrew {
  trim: Controls;
  nextTrim: number;
}

export interface RunState {
  exerciseId: string;
  t: number;
  status: "running" | "success" | "timeout";
  pose: Pose;
  /** Signed speed through the water, knots (negative = sternway). */
  speedKn: number;
  harbour: HarbourState;
  /** Under sail only: the crew's sheets. */
  sail: SailCrew | null;
  /** `leg` and `turns`: the course leg under way and the turns made round its mark so far. */
  progress: { hold: number; gate: number; station: number; bestStation: number; leg: number; turns: number };
  /** Precision at the moment of success: metres off the berth, or knots at pickup. */
  finishError: number | null;
}

const SAIL_PARAMS = sailParams(OUR_YACHT);
const EASED = engineTrimFromEase({ mainEase: 1, jibEase: 1, reef: 0 });
const START_TRIM = engineTrimFromEase({ mainEase: 0.45, jibEase: 0.5, reef: 0 });
/** The crew retrims this often, s. */
const RETRIM_SECONDS = 0.5;

/** Every exercise steps the harbour model at its fixed step. */
export const stepSeconds = (_exercise?: ManoeuvreExercise) => HARBOUR_STEP_SECONDS;

/** Wind the boat feels at time t: steady base plus a deterministic gust pattern. */
export function windAt(exercise: ManoeuvreExercise, t: number) {
  const { speed, direction, gust } = exercise.wind;
  const wave = 0.6 * Math.sin(2 * Math.PI * t / 23) + 0.4 * Math.sin(2 * Math.PI * t / 9.7 + 1);
  return { speed: Math.max(0, speed * (1 + gust * wave)), direction: (direction + gust * 40 * Math.sin(2 * Math.PI * t / 31) + 360) % 360 };
}

export function createRun(exercise: ManoeuvreExercise): RunState {
  const { start } = exercise;
  const pose = { x: start.x, y: start.y, heading: start.heading };
  const base = { exerciseId: exercise.id, t: 0, status: "running" as const, pose, speedKn: start.speedKn,
    progress: { hold: 0, gate: 0, station: 0, bestStation: 0, leg: 0, turns: 0 }, finishError: null };
  if (exercise.track === "sail") {
    const wind = windAt(exercise, 0), u = start.speedKn * KNOT;
    // The crew has trimmed for the course she starts on.
    const trim = trimForDrive(sailBoatState({ u, v: 0, heading: start.heading, heel: 0 }, wind), START_TRIM, SAIL_PARAMS);
    const harbour = createHarbourState(pose, { u, sails: { controls: trim, wind } });
    return { ...base, harbour, sail: { trim, nextTrim: RETRIM_SECONDS } };
  }
  const harbour = createHarbourState(pose, {
    u: start.speedKn * KNOT, gear: start.speedKn > 0 ? 1 : 0, engine: 0, lines: exercise.lines ? [...exercise.lines] : [],
  });
  return { ...base, harbour, sail: null };
}

export function contactsOf(run: RunState): ContactEvent[] {
  return run.harbour.contacts;
}

export function castOff(run: RunState, lineId: string): RunState {
  return { ...run, harbour: releaseLine(run.harbour, lineId) };
}

const obstacleById = (exercise: ManoeuvreExercise, id: string) => exercise.obstacles.find(o => o.id === id);
const centre = (o: SceneObstacle): Vec2 => o.shape.type === "circle" ? [o.shape.x, o.shape.y]
  : [o.shape.points.reduce((a, p) => a + p[0], 0) / o.shape.points.length, o.shape.points.reduce((a, p) => a + p[1], 0) / o.shape.points.length];

/** What the HUD calls "to target": metres, except a turn, which is degrees. */
export function targetDistance(exercise: ManoeuvreExercise, run: RunState): { value: number; unit: "m" | "deg" } {
  const goal = exercise.target, p = run.pose;
  switch (goal.type) {
    case "berth": return { value: Math.hypot(p.x - goal.x, p.y - goal.y), unit: "m" };
    case "pickup": return { value: reachDistance(exercise, run.pose, goal.targetId, goal.at), unit: "m" };
    case "leave": {
      const zone = ccw(goal.zone), hull = hullWorld(p);
      return { value: Math.max(0, ...hull.map(q => insideConvex(zone, q) ? 0 : distanceToPolygon(zone, q))), unit: "m" };
    }
    case "turn": return { value: Math.abs(angleDiff(p.heading, goal.heading)), unit: "deg" };
    case "gates": {
      const gate = goal.gates[Math.min(run.progress.gate, goal.gates.length - 1)];
      const a = centre(obstacleById(exercise, gate[0])!), b = centre(obstacleById(exercise, gate[1])!);
      return { value: Math.hypot(p.x - (a[0] + b[0]) / 2, p.y - (a[1] + b[1]) / 2), unit: "m" };
    }
    case "station": {
      const mark = centre(obstacleById(exercise, goal.markId)!);
      return { value: Math.hypot(p.x - mark[0], p.y - mark[1]), unit: "m" };
    }
    case "course": {
      const at = legPoint(exercise, goal.legs[Math.min(run.progress.leg, goal.legs.length - 1)]);
      return { value: Math.hypot(p.x - at[0], p.y - at[1]), unit: "m" };
    }
  }
}

function distanceToPolygon(poly: Vec2[], p: Vec2) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey || 1)));
    best = Math.min(best, Math.hypot(p[0] - a[0] - t * ex, p[1] - a[1] - t * ey));
  }
  return best;
}

function reachDistance(exercise: ManoeuvreExercise, pose: Pose, targetId: string, at: "bow" | "hull") {
  const target = obstacleById(exercise, targetId);
  if (!target || target.shape.type !== "circle") return Infinity;
  if (at === "hull") return clearance(hullWorld(pose), target.shape);
  const bow = toWorld(pose, [OUR_YACHT.loa / 2, 0]);
  return Math.max(0, Math.hypot(bow[0] - target.shape.x, bow[1] - target.shape.y) - target.shape.r);
}

/** The crew's sheets for this step: eased right out on the button, the
 * learner's own settings in manual, otherwise retrimmed for drive every
 * RETRIM_SECONDS from the boat as she is now. */
function crewTrim(crew: SailCrew, harbour: HarbourState, input: RunInput, wind: { speed: number; direction: number }, t: number): SailCrew {
  if (input.sheets === "ease") return { trim: EASED, nextTrim: crew.nextTrim };
  if (input.sheets === "manual") return { trim: engineTrimFromEase({ mainEase: input.mainEase ?? 0.45, jibEase: input.jibEase ?? 0.5, reef: 0 }), nextTrim: crew.nextTrim };
  if (t < crew.nextTrim && crew.trim !== EASED) return crew;
  return { trim: trimForDrive(sailBoatState(harbour, wind), crew.trim === EASED ? START_TRIM : crew.trim, SAIL_PARAMS), nextTrim: t + RETRIM_SECONDS };
}

/** The boat one fixed step (stepSeconds) on, with no goal check: what stepRun
 * scores and what the prediction line (predict.ts) looks ahead with. */
export function advanceRun(exercise: ManoeuvreExercise, run: RunState, input: RunInput): RunState {
  const t = run.t + stepSeconds(exercise);
  const world: HarbourWorld = { obstacles: exercise.obstacles, wind: windAt(exercise, run.t) };
  const sail = run.sail ? crewTrim(run.sail, run.harbour, input, world.wind, run.t) : null;
  const harbour = stepHarbour(run.harbour, sail
    ? { helm: input.helm, throttle: 0, sails: sail.trim }
    : { helm: input.helm, throttle: input.throttle }, world).state;
  return { ...run, t, harbour, sail, pose: { x: harbour.x, y: harbour.y, heading: harbour.heading }, speedKn: speedKnots(harbour) };
}

/** Advance one fixed step (stepSeconds) and check the goal. */
export function stepRun(exercise: ManoeuvreExercise, run: RunState, input: RunInput): RunState {
  if (run.status !== "running") return run;
  const dt = stepSeconds(exercise), prevPose = run.pose;
  const next = advanceRun(exercise, run, input), t = next.t;
  const goal = exercise.target, slow = (max: number) => Math.abs(next.speedKn) <= max;
  const progress = { ...next.progress };
  let done = false, finishError: number | null = null;
  switch (goal.type) {
    case "berth": {
      const off = Math.hypot(next.pose.x - goal.x, next.pose.y - goal.y);
      const inside = off <= goal.posTol && Math.abs(angleDiff(next.pose.heading, goal.heading)) <= goal.headingTol && slow(goal.maxSpeedKn);
      progress.hold = inside ? progress.hold + dt : 0;
      if (progress.hold >= goal.hold) { done = true; finishError = off; }
      break;
    }
    case "pickup": {
      const neutralOk = !goal.neutral || next.harbour.gear === 0;
      if (reachDistance(exercise, next.pose, goal.targetId, goal.at) <= goal.reach && slow(goal.maxSpeedKn) && neutralOk) {
        done = true; finishError = Math.abs(next.speedKn);
      }
      break;
    }
    case "leave": {
      const zone = ccw(goal.zone);
      if (hullWorld(next.pose).every(p => insideConvex(zone, p))) done = true;
      break;
    }
    case "turn": {
      const zone = ccw(goal.zone);
      const inside = !!insideConvex(zone, [next.pose.x, next.pose.y]) && Math.abs(angleDiff(next.pose.heading, goal.heading)) <= goal.headingTol && slow(goal.maxSpeedKn);
      progress.hold = inside ? progress.hold + dt : 0;
      if (progress.hold >= goal.hold) { done = true; finishError = Math.abs(angleDiff(next.pose.heading, goal.heading)); }
      break;
    }
    case "gates": {
      const gate = goal.gates[progress.gate];
      if (gate && segmentsCross([prevPose.x, prevPose.y], [next.pose.x, next.pose.y], centre(obstacleById(exercise, gate[0])!), centre(obstacleById(exercise, gate[1])!))) progress.gate++;
      if (progress.gate >= goal.gates.length) done = true;
      break;
    }
    case "station": {
      const mark = centre(obstacleById(exercise, goal.markId)!);
      progress.station = Math.hypot(next.pose.x - mark[0], next.pose.y - mark[1]) <= goal.radius ? progress.station + dt : 0;
      progress.bestStation = Math.max(progress.bestStation, progress.station);
      if (progress.station >= goal.seconds) done = true;
      break;
    }
    case "course": {
      const leg = goal.legs[progress.leg], p0: Vec2 = [prevPose.x, prevPose.y], p1: Vec2 = [next.pose.x, next.pose.y];
      if (leg?.kind === "gate") {
        const [a, b] = gateEnds(exercise, leg);
        if (segmentsCross(p0, p1, a, b)) { progress.leg++; progress.turns = 0; }
      } else if (leg?.kind === "round") {
        const ray = roundingRay(exercise, goal.legs, progress.leg);
        progress.turns += roundingTurn(leg.side, rayCrossing(ray.at, ray.dir, p0, p1));
        if (progress.turns >= 1) { progress.leg++; progress.turns = 0; }
      }
      if (progress.leg >= goal.legs.length) done = true;
      break;
    }
  }
  const status = done ? "success" : t >= exercise.criteria.timeLimit ? "timeout" : "running";
  return { ...next, progress, status, finishError };
}

export interface RunResult {
  success: boolean;
  stars: 0 | 1 | 2 | 3;
  time: number;
  /** Every touch, and the ones that cost a star (wrong obstacle or too fast). */
  touches: number;
  hits: number;
  hardestKn: number;
  finishError: number | null;
  /** What held back the next star, for the debrief. */
  missing: ("goal" | "contact" | "time" | "precision")[];
}

export function scoreRun(exercise: ManoeuvreExercise, run: RunState): RunResult {
  const contacts = contactsOf(run), { criteria } = exercise;
  const hits = contacts.filter(c => !criteria.allowed.includes(c.obstacleId) || c.speed / KNOT > criteria.gentleKn).length;
  const hardestKn = contacts.reduce((m, c) => Math.max(m, c.speed / KNOT), 0);
  const success = run.status === "success";
  const goal = exercise.target;
  const precise = run.finishError === null ? true
    : goal.type === "berth" ? run.finishError <= goal.posTol / 2
      : goal.type === "pickup" ? run.finishError <= goal.maxSpeedKn / 2
        : goal.type === "turn" ? run.finishError <= goal.headingTol / 2 : true;
  const missing: RunResult["missing"] = [];
  if (!success) missing.push("goal");
  if (hits > 0) missing.push("contact");
  if (run.t > criteria.parTime) missing.push("time");
  if (!precise) missing.push("precision");
  const stars = !success ? 0 : hits > 0 ? 1 : run.t <= criteria.parTime && precise ? 3 : 2;
  return { success, stars, time: run.t, touches: contacts.length, hits, hardestKn, finishError: run.finishError, missing };
}
