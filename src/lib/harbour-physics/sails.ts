// Sails as one more force on the harbour hull (ADR-0024). The sail forces,
// the crew's sheet handling and the way the sails swing across in a tack or a
// gybe are the shared trainer's (stepWithRig: the cruiser profile of
// src/lib/sailing-physics and src/features/sailing-lab/rig), so a sail that
// draws, luffs or stalls in the trainer does the same here. What this file adds
// is what the trainer does not model: the apparent wind of a boat that can
// drift sideways and go astern, the yaw moment of the sails (main alone rounds
// her up, jib alone bears her away) and the heel of this heavier hull.
import { stepWithRig } from "../../features/sailing-lab/runtime/step-rig";
import { interpolateControls } from "../../features/sailing-lab/runtime/controls";
import { initialRig, rigSide } from "../../features/sailing-lab/rig/transfer";
import { getBoatParams } from "../sailing-physics/boat";
import { computeSailForce } from "../sailing-physics/forces";
import { apparentWind, twaFromCompass } from "../sailing-physics/wind";
import { jibAreaFraction, reefAreaFraction } from "../sailing-physics/sail-plan";
import type { BoatParams, BoatState, Controls } from "../sailing-physics/types";
import { KNOT } from "./geometry";
import type { HarbourSails, HarbourState, HarbourYacht } from "./types";

const DEG = Math.PI / 180;

/** The trainer's cruiser sails and rig on a hull of this displacement: the
 * heel the sails produce is resisted by this boat's righting moment. */
export function sailParams(yacht: HarbourYacht): BoatParams {
  return getBoatParams({ displacement: yacht.displacement });
}

export interface SailForces {
  /** Forward and starboard force, N, body frame, and yaw moment, N m (positive bow to starboard). */
  drive: number;
  side: number;
  moment: number;
  heel: number;
  sails: HarbourSails;
}

/** The harbour hull as the trainer sees it: speed through the water, heel and
 * leeway (sideways slip and sternway included). The runner trims from it. */
export function sailBoatState(s: Pick<HarbourState, "u" | "v" | "heading" | "heel">, wind: { speed: number; direction: number }): BoatState {
  const speed = Math.hypot(s.u, s.v);
  return {
    trueWindSpeed: wind.speed, trueWindDir: wind.direction, heading: s.heading,
    boatSpeed: speed / KNOT, heel: s.heel,
    // The trainer's apparent wind takes the motion through the water as speed
    // along heading + leeway: any direction, sternway included, fits that form.
    leeway: speed > 1e-6 ? Math.atan2(s.v, s.u) / DEG : 0,
  };
}

/** Rig of a boat that has just set sail: sails hanging where the wind puts them. */
export function setSails(state: Pick<HarbourState, "u" | "v" | "heading" | "heel">, controls: Controls,
  wind: { speed: number; direction: number }, yacht: HarbourYacht): HarbourSails {
  const params = sailParams(yacht);
  const boat = sailBoatState(state, wind);
  const aw = apparentWind(boat.trueWindSpeed, twaFromCompass(boat.trueWindDir, boat.heading), boat.boatSpeed, boat.leeway);
  const rig = initialRig({ awa: aw.awa, aws: aw.aws,
    mainLimit: params.mainMaxOff * (1 - controls.mainSheet),
    jibLimit: params.jibMinOff + (params.jibMaxOff - params.jibMinOff) * (1 - controls.jibSheet) });
  const first = stepWithRig(boat, controls, params, rig, 0);
  return { live: { ...controls }, rig: first.motion, look: lookOf(first, wind) };
}

function lookOf(r: ReturnType<typeof stepWithRig>, wind: { speed: number; direction: number }): HarbourSails["look"] {
  return {
    trueWindSpeed: wind.speed, trueWindDir: wind.direction,
    aws: r.diag.aws, awa: r.diag.awa, mainAoA: r.diag.mainAoA, jibAoA: r.diag.jibAoA,
    mainStalled: r.diag.mainStalled, jibStalled: r.diag.jibStalled,
    main: { fill: r.main.fill, luff: r.main.luff, airSpeed: r.main.airSpeed },
    jib: { fill: r.jib.fill, luff: r.jib.luff, airSpeed: r.jib.airSpeed },
  };
}

/** One step of the sails: the crew trims toward `target`, the rig swings, and
 * the forces of the sails on the hull for this step come back. */
export function stepSails(state: HarbourState, sails: HarbourSails, target: Controls,
  wind: { speed: number; direction: number }, yacht: HarbourYacht, dt: number): SailForces {
  const params = sailParams(yacht);
  const boat = sailBoatState(state, wind);
  const live = interpolateControls(sails.live, target, dt);
  const r = stepWithRig(boat, live, params, sails.rig, dt, undefined, { yawRateDegPerS: state.r / DEG });
  const heelFactor = Math.cos(state.heel * DEG);
  const drive = r.diag.drive;
  const side = r.diag.side * heelFactor;
  // Where along the hull the side force acts: each sail's share of it, from
  // the same section model the trainer sums (slot and blanketing left out of
  // the split only; the total above has them).
  const aw = apparentWind(boat.trueWindSpeed, twaFromCompass(boat.trueWindDir, boat.heading), boat.boatSpeed, boat.leeway);
  const awsMps = aw.aws * KNOT;
  const mainArea = live.mainHoisted === false ? 0 : params.mainArea * reefAreaFraction(live.reef);
  const jibArea = params.jibArea * jibAreaFraction(live.jibFurl);
  const part = (area: number, angle: number, twist: number) => area > 0 && awsMps > 1e-4
    ? Math.abs(computeSailForce(aw.vec, awsMps, { area, angleOff: Math.abs(angle), side: rigSide(angle, r.motion.lee), twist }, 1, params.model).side)
    : 0;
  const mainPart = part(mainArea, r.motion.main, live.mainTwist), jibPart = part(jibArea, r.motion.jib, live.jibTwist);
  const total = mainPart + jibPart;
  const mainShare = total > 1e-9 ? mainPart / total : 0.5;
  const centreX = mainShare * yacht.mainCentreX + (1 - mainShare) * yacht.jibCentreX;
  const centreHeight = mainShare * params.mainCOP + (1 - mainShare) * params.jibCOP;
  // Side force at the centre of effort, plus the drive pushing at a point the
  // heel carries out to leeward: the reason a heeled boat wants to round up.
  const moment = side * centreX - drive * centreHeight * Math.sin(state.heel * DEG);
  return {
    drive, side, moment, heel: r.state.heel,
    sails: { live: r.resolvedControls, rig: r.motion, look: lookOf(r, wind) },
  };
}
