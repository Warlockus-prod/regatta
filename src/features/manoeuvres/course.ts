// A sailed course: gates to pass and marks to round, in order. Pure geometry, no React.
// The runner counts a leg done, the 2D view, the diagram and the 3D harbour draw it from here.
//
// Rounding a mark is counted topologically, not by distance: a ray runs out from the mark on
// the outside of the turn (away from the bisector of the incoming and outgoing legs). Leaving
// the mark to port the boat goes round it anticlockwise (seen from above, x east, y north), so
// it crosses that ray anticlockwise; to starboard, clockwise. Each crossing adds one turn in
// the right sense or takes one away in the wrong one, and the mark counts at plus one. A boat
// that passed it on the wrong side has to come back and go round it properly.

import type { Vec2 } from "@/lib/harbour-physics";
import type { CourseLeg, ManoeuvreExercise } from "@/data/manoeuvres";

/** Where a leg is: the middle of a gate or the mark itself. */
export function legPoint(exercise: ManoeuvreExercise, leg: CourseLeg): Vec2 {
  if (leg.kind === "gate") {
    const [a, b] = gateEnds(exercise, leg);
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  }
  return buoyAt(exercise, leg.mark);
}

/** The two buoys of a gate. */
export function gateEnds(exercise: ManoeuvreExercise, leg: Extract<CourseLeg, { kind: "gate" }>): [Vec2, Vec2] {
  return [buoyAt(exercise, leg.a), buoyAt(exercise, leg.b)];
}

function buoyAt(exercise: ManoeuvreExercise, id: string): Vec2 {
  const o = exercise.obstacles.find(x => x.id === id);
  if (!o || o.shape.type !== "circle") throw new Error(`course buoy ${id} is not a circle in ${exercise.id}`);
  return [o.shape.x, o.shape.y];
}

const unit = (v: Vec2): Vec2 => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };

/**
 * The ray a rounding is counted on: from the mark, on the outside of the turn. The leg
 * before is the start or the previous leg's point; after the last leg the course turns back.
 */
export function roundingRay(exercise: ManoeuvreExercise, legs: readonly CourseLeg[], index: number): { at: Vec2; dir: Vec2 } {
  const leg = legs[index];
  if (!leg || leg.kind !== "round") throw new Error(`leg ${index} of ${exercise.id} is not a rounding`);
  const at = legPoint(exercise, leg);
  const before: Vec2 = index > 0 ? legPoint(exercise, legs[index - 1]) : [exercise.start.x, exercise.start.y];
  const after: Vec2 = index + 1 < legs.length ? legPoint(exercise, legs[index + 1]) : before;
  const a = unit([before[0] - at[0], before[1] - at[1]]), b = unit([after[0] - at[0], after[1] - at[1]]);
  const sum: Vec2 = [a[0] + b[0], a[1] + b[1]];
  if (Math.hypot(sum[0], sum[1]) > 0.2) return { at, dir: unit([-sum[0], -sum[1]]) };
  // Straight past the mark: the ray points to the side the boat passes on.
  const t: Vec2 = [-a[0], -a[1]];
  return { at, dir: leg.side === "port" ? [t[1], -t[0]] : [-t[1], t[0]] };
}

/** +1 if the step p0 -> p1 crosses the ray anticlockwise round its origin, -1 clockwise, 0 if it does not cross. */
export function rayCrossing(at: Vec2, dir: Vec2, p0: Vec2, p1: Vec2, reach = 1e4): -1 | 0 | 1 {
  const far: Vec2 = [at[0] + dir[0] * reach, at[1] + dir[1] * reach];
  if (!segmentsCross(p0, p1, at, far)) return 0;
  const cross = dir[0] * (p1[1] - p0[1]) - dir[1] * (p1[0] - p0[0]);
  return cross > 0 ? 1 : cross < 0 ? -1 : 0;
}

/** Turns a crossing adds to a rounding: anticlockwise counts for port, clockwise for starboard. */
export const roundingTurn = (side: "port" | "starboard", crossing: -1 | 0 | 1) => side === "port" ? crossing : -crossing;

export function segmentsCross(p1: Vec2, p2: Vec2, q1: Vec2, q2: Vec2): boolean {
  const d = (a: Vec2, b: Vec2, c: Vec2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  return d(p1, p2, q1) * d(p1, p2, q2) < 0 && d(q1, q2, p1) * d(q1, q2, p2) < 0;
}

/**
 * The arrow drawn round a mark: an arc of `radius` across the outside of the turn, in the
 * direction the boat goes round, from 80 degrees before the ray to 80 after it.
 */
export function roundingArc(exercise: ManoeuvreExercise, legs: readonly CourseLeg[], index: number, radius: number, segments = 16): Vec2[] {
  const { at, dir } = roundingRay(exercise, legs, index);
  const leg = legs[index] as Extract<CourseLeg, { kind: "round" }>;
  const mid = Math.atan2(dir[1], dir[0]), span = (80 * Math.PI) / 180, sense = leg.side === "port" ? 1 : -1;
  return Array.from({ length: segments + 1 }, (_, i) => {
    const a = mid + sense * (-span + (2 * span * i) / segments);
    return [at[0] + Math.cos(a) * radius, at[1] + Math.sin(a) * radius] as Vec2;
  });
}
