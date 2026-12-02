import { describe, expect, it } from "vitest";
import {
  angleDiff, attachLine, clearance, createHarbourState, hullWorld, KNOT, OUR_YACHT, rect, REFERENCE_DISPLACEMENT, releaseLine, sailBoatState,
  sailParams, speedKnots, stepHarbour, toBody, toWorld, type HarbourInput, type HarbourState, type HarbourWorld, type HarbourYacht,
} from "./index";
import { CLASSIC_BOAT, CRUISER_BOAT } from "../sailing-physics/boat";
import { solvePolarPoint, trimForDrive } from "../sailing-physics/polar";
import type { Controls } from "../sailing-physics/types";
import { engineTrimFromEase } from "../../features/sailing-lab/runtime/trim-controls";

const calm: HarbourWorld = { obstacles: [], wind: { speed: 0, direction: 0 } };
const windFrom = (speed: number, direction: number): HarbourWorld => ({ obstacles: [], wind: { speed, direction } });
function run(s: HarbourState, input: HarbourInput, world: HarbourWorld, seconds: number, yacht: HarbourYacht = OUR_YACHT) {
  for (let i = 0; i < Math.round(seconds * 60); i++) s = stepHarbour(s, input, world, yacht).state;
  return s;
}
const rest = (heading = 0, yacht: HarbourYacht = OUR_YACHT) => createHarbourState({ x: 0, y: 0, heading }, {}, yacht);
const L = OUR_YACHT.loa;

describe("our yacht in the harbour", () => {
  it("is the drawn hull with the reference cruiser's mass and the cruiser drag profile, never a copy of them", () => {
    expect(OUR_YACHT.loa).toBe(CLASSIC_BOAT.loa);
    // ADR-0024: 12.3 t, the 46 ft cruiser of the owner's school; the sailing engine keeps its own boat.
    expect(OUR_YACHT.displacement).toBe(REFERENCE_DISPLACEMENT);
    expect(CRUISER_BOAT.displacement).not.toBe(REFERENCE_DISPLACEMENT);
    // Skin friction scales with wetted area (displacement to the 2/3), wave making is the cruiser's table.
    expect(OUR_YACHT.surgeQuadratic).toBe(Math.round(CRUISER_BOAT.hullDragK * (REFERENCE_DISPLACEMENT / CRUISER_BOAT.displacement) ** (2 / 3)));
    expect(OUR_YACHT.residuary).toBe(CRUISER_BOAT.model!.residuary);
  });

  it("a stopped boat with no wind stays exactly where it is", () => {
    const s = run(rest(37), { helm: 0, throttle: 0 }, calm, 120);
    expect([s.x, s.y, s.heading, s.u, s.v, s.r]).toEqual([0, 0, 37, 0, 0, 0]);
    // Turning the wheel in neutral without flow moves nothing either.
    const wheel = run(rest(37), { helm: 1, throttle: 0 }, calm, 30);
    expect(Math.hypot(wheel.x, wheel.y)).toBe(0);
    expect(wheel.heading).toBe(37);
  });

  it("throttle sets speed with inertia, three inputs give three different speeds", () => {
    const slow = run(rest(), { helm: 0, throttle: 0.4 }, calm, 60);
    const full = run(rest(), { helm: 0, throttle: 1 }, calm, 90);
    const astern = run(rest(), { helm: 0, throttle: -1 }, calm, 60);
    const early = run(rest(), { helm: 0, throttle: 1 }, calm, 3);
    expect(speedKnots(slow)).toBeGreaterThan(3.3);
    expect(speedKnots(slow)).toBeLessThan(4.2);
    // About 8 kn flat out: the wave-making wall of a 12.7 m waterline, not the engine, sets the top speed.
    expect(speedKnots(full)).toBeGreaterThan(7.3);
    expect(speedKnots(full)).toBeLessThan(8.2);
    expect(speedKnots(astern)).toBeLessThan(-4);
    expect(speedKnots(astern)).toBeGreaterThan(-6);
    // Twelve tonnes do not jump to speed: after 3 s at full ahead well under 2.5 kn.
    expect(speedKnots(early)).toBeLessThan(2.5);
  });

  it("stopping: coasting carries way far, full astern stops within a boat length", () => {
    const stop = (throttle: number) => {
      let s = createHarbourState({ x: 0, y: 0, heading: 0 }, { u: 3 * KNOT, gear: 1 }), t = 0;
      while (speedKnots(s) > 0.1 && t < 600) { s = stepHarbour(s, { helm: 0, throttle }, calm).state; t += 1 / 60; }
      return { t, distance: s.y };
    };
    const coast = stop(0), slow = stop(-0.4), full = stop(-1);
    expect(coast.distance).toBeGreaterThan(5 * L);
    expect(slow.distance).toBeLessThan(2.5 * L);
    expect(full.distance).toBeLessThan(L);
    expect(full.distance).toBeLessThan(slow.distance);
    expect(full.distance).toBeGreaterThan(4);
    expect(full.t).toBeLessThan(slow.t);
  });

  it("gearbox waits in neutral when going from ahead to astern", () => {
    let s = run(rest(), { helm: 0, throttle: 1 }, calm, 5);
    let neutralSteps = 0;
    for (let i = 0; i < 120; i++) { s = stepHarbour(s, { helm: 0, throttle: -1 }, calm).state; if (s.gear === 0) neutralSteps++; }
    expect(neutralSteps / 60).toBeGreaterThanOrEqual(OUR_YACHT.gearShift - 1 / 60);
    expect(s.gear).toBe(-1);
  });

  it("prop walk: a right-handed prop kicks the stern to port astern, a left-handed one to starboard", () => {
    for (const [throttle, least] of [[-0.4, 1], [-1, 6]] as const) {
      const right = run(rest(), { helm: 0, throttle }, calm, 8);
      const lefty: HarbourYacht = { ...OUR_YACHT, propHand: "left" };
      const left = run(rest(0, lefty), { helm: 0, throttle }, calm, 8, lefty);
      // Stern to port means the bow swings to starboard: heading increases.
      expect(angleDiff(right.heading, 0)).toBeGreaterThan(least);
      expect(angleDiff(left.heading, 0)).toBeCloseTo(-angleDiff(right.heading, 0), 6);
      // The transom really moved to port of where it started.
      const stern = toWorld(right, [-L / 2, 0]);
      expect(toBody({ x: 0, y: 0, heading: 0 }, stern)[1]).toBeLessThan(throttle === -1 ? -1 : -0.2);
    }
    // A saildrive kicks, but less than a shaft drive: under 15 degrees in 8 s at full astern.
    expect(angleDiff(run(rest(), { helm: 0, throttle: -1 }, calm, 8).heading, 0)).toBeLessThan(15);
    // Ahead the walk is weaker and the other way.
    const ahead = stepHarbour(run(rest(), { helm: 0, throttle: 1 }, calm, 2), { helm: 0, throttle: 1 }, calm).diag;
    const astern = stepHarbour(run(rest(), { helm: 0, throttle: -1 }, calm, 2), { helm: 0, throttle: -1 }, calm).diag;
    expect(Math.sign(ahead.propWalkForce)).toBe(-Math.sign(astern.propWalkForce));
    expect(Math.abs(ahead.propWalkForce)).toBeLessThan(Math.abs(astern.propWalkForce));
  });

  it("twin rudders sit out of the prop wash: no steering from rest, they bite once she moves", () => {
    const turn = (throttle: number, seconds: number, yacht: HarbourYacht = OUR_YACHT) => angleDiff(
      run(rest(0, yacht), { helm: 1, throttle }, calm, seconds, yacht).heading, run(rest(0, yacht), { helm: -1, throttle }, calm, seconds, yacht).heading);
    expect(Math.abs(turn(-1, 3))).toBeLessThan(0.5);
    expect(Math.abs(turn(0.4, 3))).toBeLessThan(1);
    expect(Math.abs(turn(1, 3))).toBeLessThan(2);
    // The same burst on a boat with one rudder in the propeller stream swings her: the difference is the wash.
    expect(turn(1, 3, { ...OUR_YACHT, propWash: 2.5 })).toBeGreaterThan(10);
    // With 3 kn of way on, the same wheel turns her briskly.
    const moving = () => createHarbourState({ x: 0, y: 0, heading: 0 }, { u: 3 * KNOT, gear: 1, engine: 0.4 });
    const port = run(moving(), { helm: -1, throttle: 0.4 }, calm, 3), starboard = run(moving(), { helm: 1, throttle: 0.4 }, calm, 3);
    expect(angleDiff(starboard.heading, port.heading)).toBeGreaterThan(8);
    // With real sternway the rudders bite, reversed: wheel to starboard, stern to starboard, bow to port.
    const sternway = () => createHarbourState({ x: 0, y: 0, heading: 0 }, { u: -2 * KNOT, gear: -1, engine: -0.4 });
    const a = run(sternway(), { helm: 1, throttle: -0.4 }, calm, 5), b = run(sternway(), { helm: -1, throttle: -0.4 }, calm, 5);
    expect(angleDiff(a.heading, b.heading)).toBeLessThan(-5);
  });

  it("a blade hard over at speed stalls: past about 22 degrees it pushes less and brakes more", () => {
    const at = (deg: number) => {
      const s: HarbourState = { ...createHarbourState({ x: 0, y: 0, heading: 0 }, { u: 6 * KNOT, gear: 1, engine: 1 }), rudder: deg * Math.PI / 180 };
      return stepHarbour(s, { helm: deg / 35, throttle: 1 }, calm).diag;
    };
    const linear = at(11), peak = at(22), hard = at(35);
    expect(Math.abs(peak.rudderForce)).toBeGreaterThan(1.8 * Math.abs(linear.rudderForce));
    expect(Math.abs(hard.rudderForce)).toBeLessThan(Math.abs(peak.rudderForce));
    expect(Math.abs(hard.rudderForce)).toBeGreaterThan(0.5 * Math.abs(peak.rudderForce));
    // Full rudder in a steady turn costs speed: the blade across the flow is a brake.
    const steady = (helm: number) => run(run(rest(), { helm: 0, throttle: 0.4 }, calm, 40), { helm, throttle: 0.4 }, calm, 60);
    expect(speedKnots(steady(1))).toBeLessThan(0.8 * speedKnots(steady(0.3)));
  });

  it("turning circle at slow ahead with full rudder is about two boat lengths, pivoting a third from the bow", () => {
    let s = run(rest(), { helm: 0, throttle: 0.4 }, calm, 40);
    let minX = Infinity, maxX = -Infinity;
    for (let i = 0; i < 120 * 60; i++) {
      s = stepHarbour(s, { helm: 1, throttle: 0.4 }, calm).state;
      if (i > 3600) { minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x); }
    }
    expect((maxX - minX) / L).toBeGreaterThan(1.2);
    expect((maxX - minX) / L).toBeLessThan(2.5);
    // The stern slides out of the turn: drift of a few to fifteen degrees.
    const drift = Math.atan2(-s.v, s.u) * 180 / Math.PI;
    expect(drift).toBeGreaterThan(4);
    expect(drift).toBeLessThan(15);
    // The pivot point (no sideways motion) lies about a third of her length from the bow going ahead...
    const pivotFromBow = (state: HarbourState) => (L / 2 + state.v / state.r) / L;
    expect(pivotFromBow(s)).toBeGreaterThan(0.2);
    expect(pivotFromBow(s)).toBeLessThan(0.4);
    // ...and moves aft, past midships, going astern.
    let back = run(rest(), { helm: 0, throttle: -0.4 }, calm, 40);
    back = run(back, { helm: 1, throttle: -0.4 }, calm, 60);
    expect(pivotFromBow(back)).toBeGreaterThan(0.55);
  });

  it("keeps her course with the wheel amidships ahead, wanders more astern", () => {
    const kicked = (throttle: number) => {
      const s = run(rest(), { helm: 0, throttle }, calm, 40);
      return run({ ...s, r: 0.05 }, { helm: 0, throttle }, calm, 10).r / 0.05;
    };
    expect(Math.abs(kicked(0.4))).toBeLessThan(0.05);
    expect(Math.abs(kicked(1))).toBeLessThan(0.05);
    expect(kicked(-0.4)).toBeGreaterThan(0.15);
  });

  it("wind blows the bow off downwind and drifts the boat to leeward", () => {
    const offWind = (speed: number) => Math.abs(angleDiff(run(rest(5), { helm: 0, throttle: 0 }, windFrom(speed, 0), 60).heading, 0));
    expect(offWind(8)).toBeGreaterThan(10);
    expect(offWind(15)).toBeGreaterThan(45);
    expect(offWind(25)).toBeGreaterThan(offWind(15));
    // Beam on to 15 kn: leeward drift near 0.5-1 kn, bow falling off to leeward.
    const beam = run(rest(90), { helm: 0, throttle: 0 }, windFrom(15, 0), 20);
    expect(beam.y).toBeLessThan(-2);
    expect(Math.hypot(beam.u, beam.v) / KNOT).toBeGreaterThan(0.4);
    expect(Math.hypot(beam.u, beam.v) / KNOT).toBeLessThan(1.1);
    expect(beam.heading).toBeGreaterThan(95);
    // The same from the other side mirrors the swing.
    const mirror = run(rest(270), { helm: 0, throttle: 0 }, windFrom(15, 0), 20);
    expect(angleDiff(mirror.heading, 270)).toBeCloseTo(-angleDiff(beam.heading, 90), 6);
  });

  it("detects contacts, scores their energy and never lets the hull pass through", () => {
    const pontoon = { id: "p", kind: "pontoon" as const, shape: { type: "poly" as const, points: rect(0, 12, 40, 2) } };
    const world: HarbourWorld = { obstacles: [pontoon], wind: { speed: 0, direction: 0 } };
    const hit = (kn: number) => {
      let s = createHarbourState({ x: 0, y: 4, heading: 0 }, { u: kn * KNOT }), maxDepth = -Infinity;
      for (let i = 0; i < 600; i++) {
        s = stepHarbour(s, { helm: 0, throttle: 0 }, world).state;
        maxDepth = Math.max(maxDepth, toWorld(s, [OUR_YACHT.loa / 2, 0])[1] - 11);
      }
      return { s, maxDepth };
    };
    const soft = hit(0.5), hard = hit(2);
    expect(soft.s.contacts).toHaveLength(1);
    expect(soft.s.contacts[0]).toMatchObject({ obstacleId: "p", kind: "pontoon" });
    expect(hard.s.contacts[0].speed).toBeGreaterThan(soft.s.contacts[0].speed * 2);
    expect(hard.s.contacts[0].energy).toBeGreaterThan(soft.s.contacts[0].energy * 4);
    expect(hard.maxDepth).toBeLessThan(0.3);
    expect(hard.s.u).toBeLessThan(0.3);
    // Piles and buoys (circles) are found too, including against the side of the hull.
    const pile: HarbourWorld = { obstacles: [{ id: "pile", kind: "pile", shape: { type: "circle", x: 3, y: 0, r: 0.2 } }], wind: { speed: 10, direction: 270 } };
    let drift = rest(), minGap = Infinity;
    for (let i = 0; i < 15 * 60; i++) {
      drift = stepHarbour(drift, { helm: 0, throttle: 0 }, pile).state;
      minGap = Math.min(minGap, clearance(hullWorld(drift), { type: "circle", x: 3, y: 0, r: 0 }));
    }
    expect(drift.contacts.length).toBeGreaterThan(0);
    expect(drift.contacts.every(c => c.obstacleId === "pile")).toBe(true);
    // Wind drift speed at first touch, and the pile never gets inside the hull.
    expect(drift.contacts[0].speed).toBeGreaterThan(0.05);
    expect(drift.contacts[0].speed).toBeLessThan(0.6);
    expect(minGap).toBeGreaterThan(0.1);
  });

  it("a mooring line holds the boat; releasing it lets the wind take her", () => {
    const line = { id: "bow", cleat: [OUR_YACHT.loa / 2, 0] as const, anchor: [0, 12] as const, length: 5 };
    const world = windFrom(15, 0);
    let s = attachLine(rest(), line);
    s = run(s, { helm: 0, throttle: 0 }, world, 60);
    const cleat = toWorld(s, line.cleat);
    expect(Math.hypot(cleat[0] - line.anchor[0], cleat[1] - line.anchor[1])).toBeLessThan(line.length + 0.3);
    // Lying to a buoy the bow points roughly into the wind.
    expect(Math.abs(angleDiff(s.heading, 0))).toBeLessThan(25);
    const free = run(releaseLine(s, "bow"), { helm: 0, throttle: 0 }, world, 30);
    expect(free.y).toBeLessThan(s.y - 3);
  });

  it("is deterministic and finite", () => {
    const world: HarbourWorld = { obstacles: [{ id: "b", kind: "boat", shape: { type: "poly", points: rect(6, 0, 4, 12) } }], wind: { speed: 22, direction: 250 } };
    const inputs = (i: number): HarbourInput => ({ helm: Math.sin(i / 50), throttle: Math.cos(i / 90) });
    let a = rest(), b = rest();
    for (let i = 0; i < 3000; i++) { a = stepHarbour(a, inputs(i), world).state; b = stepHarbour(b, inputs(i), world).state; }
    expect(a).toEqual(b);
    expect([a.x, a.y, a.u, a.v, a.r, a.heading].every(Number.isFinite)).toBe(true);
  });
});

const START_TRIM = engineTrimFromEase({ mainEase: 0.45, jibEase: 0.5, reef: 0 });
const EASED = engineTrimFromEase({ mainEase: 1, jibEase: 1, reef: 0 });
const knots = (s: HarbourState) => Math.sign(s.u) * Math.hypot(s.u, s.v) / KNOT;

/** Under sail with a crew that retrims for drive every half second, as the
 * Manoeuvres runner does; `pilot` holds the helm, `sheets` can override the trim. */
function sail(heading: number, tws: number, seconds: number, o: {
  u?: number; start?: HarbourState; pilot?: (s: HarbourState) => number; sheets?: (s: HarbourState, trimmed: Controls) => Controls;
} = {}) {
  const world = windFrom(tws, 0), params = sailParams(OUR_YACHT);
  let s = o.start ?? createHarbourState({ x: 0, y: 0, heading }, { u: o.u ?? 2 * KNOT, sails: { controls: START_TRIM, wind: world.wind } });
  let trim = START_TRIM;
  for (let i = 0; i < seconds * 60; i++) {
    if (i % 30 === 0) trim = trimForDrive(sailBoatState(s, world.wind), trim, params);
    const sheets = o.sheets ? o.sheets(s, trim) : trim;
    s = stepHarbour(s, { helm: o.pilot ? o.pilot(s) : 0, throttle: 0, sails: sheets }, world).state;
  }
  return s;
}
const holding = (heading: number) => (s: HarbourState) => Math.max(-1, Math.min(1, angleDiff(heading, s.heading) / 15 - s.r * 2));

describe("our yacht in the harbour under sail", () => {
  it("sails at the trainer's speeds, a little slower for twelve tonnes, fastest on a reach", () => {
    const speed = (twa: number) => knots(sail(twa, 12, 90, { pilot: holding(twa) }));
    const beam = speed(90), close = speed(45), broad = speed(150);
    const trainer = solvePolarPoint(90, 12).speed;
    expect(beam / trainer).toBeGreaterThan(0.75);
    expect(beam / trainer).toBeLessThan(1);
    expect(close).toBeLessThan(beam);
    expect(broad).toBeLessThan(beam);
    expect(close).toBeGreaterThan(4);
  });

  it("heels and makes leeway close-hauled, more in more wind, and the keel grips less as she heels", () => {
    const at = (tws: number) => sail(45, tws, 90, { pilot: holding(45) });
    const light = at(8), fresh = at(18);
    // Wind from port: heel to starboard (positive), drift to starboard (positive v).
    expect(light.heel).toBeGreaterThan(2);
    expect(fresh.heel).toBeGreaterThan(light.heel + 10);
    const leeway = (s: HarbourState) => Math.atan2(s.v, s.u) * 180 / Math.PI;
    expect(leeway(light)).toBeGreaterThan(2);
    expect(leeway(light)).toBeLessThan(10);
    expect(leeway(fresh)).toBeGreaterThan(leeway(light));
  });

  it("head to wind she stops within a few lengths and then makes sternway, in irons", () => {
    const world = windFrom(12, 0);
    let s = createHarbourState({ x: 0, y: 0, heading: 0 }, { u: 5 * KNOT, sails: { controls: START_TRIM, wind: world.wind } });
    let furthest = 0, astern = false;
    for (let i = 0; i < 70 * 60; i++) {
      s = stepHarbour(s, { helm: 0, throttle: 0, sails: START_TRIM }, world).state;
      furthest = Math.max(furthest, s.y);
      if (s.u < -0.15) astern = true;
    }
    expect(furthest).toBeGreaterThan(2 * L);
    expect(furthest).toBeLessThan(4 * L);
    expect(astern).toBe(true);
    expect(s.y).toBeLessThan(furthest - 1);
  });

  it("balance: a little weather helm with both sails, the main alone rounds her up, the jib alone bears her away", () => {
    const freeHelm = (sheets: (c: Controls) => Controls) => {
      const held = sail(90, 12, 40, { pilot: holding(90), sheets: (_, c) => sheets(c) });
      return sail(90, 12, 20, { start: held, sheets: (_, c) => sheets(c) }).heading;
    };
    const both = freeHelm(c => c), main = freeHelm(c => ({ ...c, jibFurl: 1 })), jib = freeHelm(c => ({ ...c, mainHoisted: false }));
    // Wind from the north, heading east: rounding up means turning toward north, heading below 90.
    expect(both).toBeLessThan(90);
    expect(both).toBeGreaterThan(60);
    expect(main).toBeLessThan(both);
    expect(jib).toBeGreaterThan(95);
  });

  it("easing the sheets right out takes the drive away", () => {
    const trimmed = sail(90, 12, 40, { pilot: holding(90) });
    const eased = sail(90, 12, 30, { start: trimmed, pilot: holding(90), sheets: () => EASED });
    expect(knots(eased)).toBeLessThan(0.6 * knots(trimmed));
  });

  it("tacks through the wind: the sails cross to the other side and she sails off on the new tack", () => {
    const before = sail(45, 12, 40, { pilot: holding(45) });
    expect(before.sails!.rig.lee).toBe(1);
    const after = sail(45, 12, 30, { start: before, pilot: holding(315) });
    expect(Math.abs(angleDiff(after.heading, 315))).toBeLessThan(10);
    expect(after.sails!.rig.lee).toBe(-1);
    expect(knots(after)).toBeGreaterThan(3);
  });

  it("is deterministic and finite under sail, also with no wind at all", () => {
    const zigzag = (s: HarbourState) => Math.sin(s.t / 3);
    const a = sail(60, 14, 40, { pilot: zigzag }), b = sail(60, 14, 40, { pilot: zigzag });
    expect(a).toEqual(b);
    const still = sail(60, 0, 20, { u: 0 });
    expect([still.x, still.y, still.u, still.v, still.r, still.heel].every(Number.isFinite)).toBe(true);
    expect(Math.hypot(still.x, still.y)).toBe(0);
  });
});
