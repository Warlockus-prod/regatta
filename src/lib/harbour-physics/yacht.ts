// Our yacht in the harbour (ADR-0020, recalibrated by ADR-0024). The hull
// length is the drawn yacht's (CLASSIC_BOAT.loa, read, never copied); mass,
// waterline, engine and propeller are those of the 46 ft production cruiser the
// owner's school sails (decisions 2026-12-01: "Bavaria 46, the big one", the
// 2014-2019 Cruiser 46 with two rudders). The brand is a
// reference for numbers only and never appears in the interface (AGENTS.md,
// "Границы продукта"). The sailing engine (src/lib/sailing-physics) keeps its
// own abstract 8 t boat: ADR-0001 and ADR-0021 are unchanged.
//
// Sources for the reference numbers (builder data, yacht.de test, broker spec
// sheets and magazine tests, collected 2026-12-01, see
// docs/design/harbour-manoeuvres-backlog.md s.9): the Farr-designed Cruiser 46
// of 2014-2019, hull 13.6 m, beam 4.35 m, 12.25-12.6 t, waterline about
// 12.7 m, twin rudders, Volvo D2-55 (55 hp) on a saildrive with a fixed
// three-blade propeller, about 8 kn flat out and 6.5-7 kn cruising. Twin
// rudders sit either side of the centreline, out of the propeller's stream:
// she does not steer from a standstill and needs way on before the rudders bite.
// Everything else (added masses, damping, prop walk, rudder) is an
// order-of-magnitude value chosen so the behaviour a skipper relies on comes
// out right; the measured table lives in step.test.ts. Not a certified model.
import { CLASSIC_BOAT, CRUISER_BOAT } from "../sailing-physics/boat";
import { SAIL_PLAN } from "../sailing-physics/sail-plan";
import { RIG_PASSPORT } from "../../features/sailing-lab/rig/passport";
import type { HarbourYacht, Vec2 } from "./types";

const L = CLASSIC_BOAT.loa;
const B = 4.2;
/** Reference displacement of the 46 ft cruiser, kg (ADR-0024). */
export const REFERENCE_DISPLACEMENT = 12300;
const M = REFERENCE_DISPLACEMENT;

/** Convex hull outline, [forward, starboard] metres from midships. */
function outline(loa: number, beam: number): Vec2[] {
  const h = loa / 2, b = beam / 2;
  const starboard: Vec2[] = [[h, 0], [0.7 * h, 0.64 * b], [0.2 * h, b], [-0.4 * h, b], [-h, 0.84 * b]];
  const port = starboard.slice(1).reverse().map(([x, y]) => [x, -y] as Vec2);
  return [...starboard, ...port];
}

// Where the sails push sideways: the centroid of each sail's triangle in the
// drawn rig (mast at RIG_PASSPORT.mainPivot, the jib tack SAIL_PLAN.jib.luffOffset
// ahead of the mast head, booms and feet from SAIL_PLAN).
const MAST_X = RIG_PASSPORT.mainPivot.forward;
const MAIN_CENTRE_X = MAST_X - SAIL_PLAN.main.foot / 3;
const JIB_TACK_X = MAST_X - SAIL_PLAN.jib.luffOffset;
const JIB_FOOT = 2 * SAIL_PLAN.jib.area / SAIL_PLAN.jib.height;
const JIB_CENTRE_X = (JIB_TACK_X + MAST_X + (JIB_TACK_X - JIB_FOOT)) / 3;

export const OUR_YACHT: HarbourYacht = {
  loa: L,
  beam: B,
  displacement: M,
  massSurge: M * 1.08,
  massSway: M * 1.9,
  inertiaYaw: M * (0.27 * L) ** 2 * 1.6,
  lwl: 12.7,
  surgeLinear: 60,
  // Skin friction of the cruiser profile (ADR-0021: 55 N per (m/s)^2 for 8 t),
  // scaled with wetted area, which grows as displacement to the power 2/3.
  surgeQuadratic: Math.round(CRUISER_BOAT.hullDragK * (M / CRUISER_BOAT.displacement) ** (2 / 3)),
  residuary: CRUISER_BOAT.model!.residuary,
  asternDragFactor: 2.2,
  propDrag: 40,
  swayLinear: 1200,
  swayKeelLift: 5500,
  swayQuadratic: 4000,
  // Effective centre of the keel's and hull's side force: a fin keel lifts at
  // about a quarter of its chord, ahead of its middle, and a drifting hull
  // loads its forward body. Placed so that with both sails drawing she carries
  // a little weather helm and, left alone, rounds up (main alone more, jib
  // alone bears away), as a cruiser should.
  lateralCentre: 0.04 * L,
  munkShare: 0.35,
  yawLinear: 6000,
  yawSpeed: 20000,
  yawQuadratic: 200000,
  thrustAhead: 5000,
  thrustAstern: 2400,
  thrustZeroSpeed: 13,
  engineLag: 0.7,
  gearShift: 0.6,
  propX: -0.2 * L,
  propHand: "right",
  // A saildrive's propeller sits low and well clear of the hull: less paddle
  // wheel than a shaft drive, still a clear kick of the stern going astern.
  propWalkAstern: 0.4,
  propWalkAheadRatio: 0.25,
  propWalkFadeSpeed: 1.5,
  rudderX: -0.43 * L,
  rudderGain: 1500,
  rudderStall: 22 * Math.PI / 180,
  rudderDownwash: 0.7,
  rudderDragGain: 300,
  rudderMax: 35 * Math.PI / 180,
  rudderRate: 60 * Math.PI / 180,
  // Twin rudders: almost none of the propeller stream reaches them.
  propWash: 0.3,
  windageFront: 6 * 0.7,
  windageSide: 26 * 0.9,
  windageCentreBase: 0.08,
  windageCentreSlope: 0.14,
  hull: outline(L, B),
  mainCentreX: MAIN_CENTRE_X,
  jibCentreX: JIB_CENTRE_X,
};

/** Hull outline of a moored neighbour of a given size, for scenes. */
export function hullOutline(loa: number, beam: number): Vec2[] {
  return outline(loa, beam);
}
