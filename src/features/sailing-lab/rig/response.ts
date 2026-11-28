import { sectionTwistDegrees } from "@/lib/sailing-physics/forces";
import { clamp } from "../runtime/math";

export type SailStatus = "calm" | "inIrons" | "luffing" | "stalled" | "drawing" | "transferring";

/** Bounded visual cloth response, not a membrane/CFD solver. Pressure fills
 * the cut shape; trim controls attachment. A stalled sail can still be full. */
export function sailResponse(awsKn: number, aoa: number, stalled: boolean, downwind: boolean, inIrons: boolean) {
  const air = Math.max(0, Number.isFinite(awsKn) ? awsKn : 0);
  const q = 0.5 * 1.225 * (air * 0.514444) ** 2;
  const pressure = 1 - Math.exp(-q / 9);
  const attached = inIrons ? 0 : clamp((aoa - 1) / 7, 0, 1);
  const fill = attached * pressure;
  const luff = (1 - attached) * pressure;
  const status: SailStatus = air < 2 ? "calm" : inIrons ? "inIrons" : attached < 0.45 ? "luffing" : stalled && !downwind ? "stalled" : "drawing";
  return { fill, luff, attachment: attached, airSpeed: air, status };
}

/** The force model's own luff reading, the one the trim coach reports
 * (trim-coach.ts: angle of attack under 7 deg where flow should be attached).
 * The drawn cloth uses it as a floor, so the picture never stays taut while
 * the hint says "luffing". Downwind (|TWA| > 135) the coach reads no luff. */
export function engineLuff(awsKn: number, aoa: number, twaAbs: number) {
  if (!(twaAbs <= 135) || !Number.isFinite(aoa)) return 0;
  const air = Math.max(0, Number.isFinite(awsKn) ? awsKn : 0);
  const pressure = 1 - Math.exp(-(0.5 * 1.225 * (air * 0.514444) ** 2) / 9);
  return clamp((7 - aoa) / 6, 0, 1) * pressure;
}

/** Retain the sign lost in the engine's absolute angle-of-attack diagnostic.
 * An over-eased flexible sail unloads instead of looking like a drawing sail. */
export function signedSailIncidence(awa: number, angleOff: number, twist: number) {
  let incidence = 0;
  for (let i = 0; i < 5; i++) {
    const height = (i + .5) / 5;
    incidence += (Math.abs(awa) - angleOff - sectionTwistDegrees(twist, height)) * 2 * (1 - height) / 5;
  }
  return incidence;
}
