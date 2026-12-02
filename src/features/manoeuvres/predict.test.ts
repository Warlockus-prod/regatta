import { describe, expect, it } from "vitest";
import { manoeuvreById, type ManoeuvreExercise } from "@/data/manoeuvres";
import { castOff, createRun, stepRun, stepSeconds, type RunInput, type RunState } from "./runner";
import { continuePrediction, predict, PREDICT_SECONDS, startPrediction } from "./predict";

// Contract (owner decision 2026-12-01): the prediction line shows where the
// yacht will be if the wheel, the lever and the sheets stay as they are now.
// It is the attempt's own model run ahead, so holding the controls lands her
// exactly on the line's end; it never changes the attempt; it stops at the
// first touch the score would count as a hit and carries on through a gentle
// touch the exercise allows.

const get = (id: string) => manoeuvreById(id)!;
function warm(exercise: ManoeuvreExercise, input: RunInput, seconds: number, run = createRun(exercise)): RunState {
  for (let i = 0; i < Math.round(seconds / stepSeconds(exercise)); i++) run = stepRun(exercise, run, input);
  return run;
}
function hold(exercise: ManoeuvreExercise, run: RunState, input: RunInput, seconds: number): RunState {
  for (let i = 0; i < Math.round(seconds / stepSeconds(exercise)); i++) run = stepRun(exercise, run, input);
  return run;
}

describe("prediction line", () => {
  it("ends exactly where she is after holding the controls, under engine and under sail", () => {
    const cases: [string, RunInput][] = [
      ["turn-fairway", { helm: 0.6, throttle: 0.4, sheets: "trim" }],
      ["gates-sail", { helm: -0.3, throttle: 0, sheets: "trim" }],
      ["buoy-sail", { helm: 0.2, throttle: 0, sheets: "ease" }],
    ];
    for (const [id, input] of cases) {
      const e = get(id), run = warm(e, input, 5);
      const line = predict(e, run, input);
      expect(line.hit).toBeNull();
      expect(line.seconds).toBeCloseTo(PREDICT_SECONDS, 6);
      const later = hold(e, run, input, PREDICT_SECONDS);
      expect(line.end.x).toBe(later.pose.x);
      expect(line.end.y).toBe(later.pose.y);
      expect(line.end.heading).toBe(later.pose.heading);
      expect(line.points[0]).toEqual([run.pose.x, run.pose.y]);
      expect(line.points.length).toBe(PREDICT_SECONDS / 0.25 + 1);
    }
  });

  it("bends the way the wheel is turned and moves when the wheel does", () => {
    const e = get("gates-sail"), run = warm(e, { helm: 0, throttle: 0, sheets: "trim" }, 4);
    const straight = predict(e, run, { helm: 0, throttle: 0, sheets: "trim" });
    const port = predict(e, run, { helm: -1, throttle: 0, sheets: "trim" });
    const starboard = predict(e, run, { helm: 1, throttle: 0, sheets: "trim" });
    const turn = (a: number, b: number) => ((b - a + 540) % 360) - 180;
    expect(turn(run.pose.heading, port.end.heading)).toBeLessThan(-20);
    expect(turn(run.pose.heading, starboard.end.heading)).toBeGreaterThan(20);
    expect(Math.abs(turn(run.pose.heading, straight.end.heading))).toBeLessThan(Math.abs(turn(run.pose.heading, port.end.heading)));
  });

  it("is worked a few steps at a time to the same line, and never touches the attempt", () => {
    const e = get("alongside-onshore"), input: RunInput = { helm: 0.3, throttle: 0.4, sheets: "trim" };
    const run = warm(e, input, 3), before = JSON.stringify(run);
    const job = startPrediction(e, run, input);
    let line = null, frames = 0;
    while (!line) { line = continuePrediction(job, 37); frames++; }
    expect(frames).toBe(Math.ceil(PREDICT_SECONDS / stepSeconds(e) / 37));
    expect(line).toEqual(predict(e, run, input));
    expect(JSON.stringify(run)).toBe(before);
  });

  it("stops at the first hit, not at fenders on the pontoon", () => {
    // Full ahead at the neighbour moored ahead in the fairway: a hit, the line ends there.
    const fairway = get("turn-fairway"), run = createRun(fairway);
    const ram = predict(fairway, run, { helm: 0, throttle: 1, sheets: "trim" }, 60);
    expect(ram.hit).not.toBeNull();
    expect(fairway.criteria.allowed).not.toContain(ram.hit!.obstacleId);
    expect(ram.seconds).toBeLessThan(60);
    // The real attempt hits the same thing at the same moment.
    const rammed = hold(fairway, run, { helm: 0, throttle: 1, sheets: "trim" }, ram.seconds);
    expect(rammed.harbour.contacts.map(c => c.obstacleId)).toContain(ram.hit!.obstacleId);
    // Lying on the spring, the wind pressing her onto the fenders: the whole line, no hit.
    const spring = get("leave-onshore"), start = createRun(spring);
    const lying = predict(spring, warm(spring, { helm: 0, throttle: 0, sheets: "trim" }, 3), { helm: 0, throttle: 0, sheets: "trim" });
    expect(lying.hit).toBeNull();
    expect(lying.seconds).toBeCloseTo(PREDICT_SECONDS, 6);
    // Cast off and idle: the line carries on without the line ashore.
    const free = predict(spring, castOff(start, spring.lines![0].id), { helm: 0, throttle: 0, sheets: "trim" });
    expect(free.points.length).toBeGreaterThan(2);
  });
});
