// Harbour mode (Manoeuvres section): low-speed 3-DOF model of our yacht under
// engine and, since ADR-0024, under sail. Separate from src/lib/sailing-physics,
// whose constants it never changes; it reads the shared hull length, the
// cruiser drag profile and the trainer's sail forces.
export * from "./types";
export { OUR_YACHT, REFERENCE_DISPLACEMENT, hullOutline } from "./yacht";
export { HARBOUR_STEP_SECONDS, attachLine, createHarbourState, hullWorld, releaseLine, speedKnots, stepHarbour, type HarbourInit } from "./step";
export { sailBoatState, sailParams } from "./sails";
export { angleDiff, axes, ccw, clearance, compass, insideConvex, KNOT, rect, toBody, toWorld, type Pose } from "./geometry";
