import { Box3, Quaternion, Vector3 } from "three";
import { FORESTAY_AXIS, sailPoint, type SailKind } from "./sails/geometry";
import type { YachtState } from "./types";
import { boomPoint, mainsheetPath, travelerPoint } from "../sailing-lab/rig/layout";
import { toGlb } from "../sailing-lab/rig/passport";

/** `course`, `turn` and `chart` are fixed to the true wind (lesson pictures of the
 * points of sail); `lead` and `winch` are close-ups of the jib sheet's lead
 * car and of the cockpit winch with the halyard clutch, `boom` of the whole boom
 * with its outhaul, `vang` of the mast foot and the vang, `helm` of the wheel and
 * the heeled cockpit. */
export type CameraView = "whole" | "sails" | "main" | "jib" | "stern" | "deck" | "mainsheet" | "course" | "turn" | "chart" | "lead" | "winch" | "boom" | "vang" | "helm";
export const GEAR_VIEWS: readonly CameraView[] = ["mainsheet", "lead", "winch", "boom", "vang", "helm"];
export const YACHT_CAMERA_FOV = 42;

/** The same fitted yacht and equipment presets in the trainer and the race. */
export function fitYachtCamera(view: CameraView, state: YachtState, aspect: number) {
  const detail = view === "main" || view === "jib";
  const bounds = view === "deck"
    ? [new Vector3(-7, -0.2, -2.5), new Vector3(7, 4.5, 2.5)]
    : [new Vector3(-7, -0.5, -4), new Vector3(7, 20.5, 4)];
  const side = Math.sign(state.boomAngle) || 1;
  const direction = view === "stern" ? new Vector3(-1, 0.14, side * 0.12)
    : view === "sails" ? new Vector3(0.3, 0.08, -side) : new Vector3(-0.8, view === "deck" ? 0.8 : 0.18, -side);
  const silhouette = view === "deck" || detail ? undefined : [
    [-7, 0, -2.3], [-7, 0, 2.3], [7, 0, -2.3], [7, 0, 2.3],
    [0.3, 20.5, 0], [-1, 19, -1], [1, 19, 1], [-5, 4, -5], [-5, 4, 5], [6.3, 1.5, 0],
  ].map(([x, y, z]) => new Vector3(x, y, z));
  const fit = view === "mainsheet" ? fitMainsheetCamera(state, aspect)
    : view === "lead" || view === "winch" ? fitGearCamera(view, side, aspect)
    : view === "boom" || view === "vang" || view === "helm" ? fitRigCamera(view, state, aspect)
    : detail ? fitSailCamera(view, state, aspect)
    : view === "course" || view === "turn" || view === "chart" ? fitCamera(bounds[0], bounds[1], windFixedDirection(view, state), aspect, YACHT_CAMERA_FOV, view === "chart" ? 2.4 : 1.12, silhouette)
    : fitCamera(bounds[0], bounds[1], direction, aspect, YACHT_CAMERA_FOV, 1.12, silhouette);
  const yaw = (90 - (state.heading ?? 90)) * Math.PI / 180;
  fit.position.applyAxisAngle(new Vector3(0, 1, 0), yaw);
  fit.target.applyAxisAngle(new Vector3(0, 1, 0), yaw);
  return { ...fit, fov: YACHT_CAMERA_FOV };
}

/**
 * A high three-quarter view that stays put relative to the true wind, in the
 * yacht's own frame (+X bow, +Z starboard). The camera stands high and
 * downwind, so the wind blows from the top of the picture towards the viewer
 * and the yacht turns on the picture as its course changes: in irons it shows
 * its stern, on a run its bow. `course` stands 30 deg off the wind axis so the
 * sails show their shape; `turn` stands on the axis, so the two tacks of a turn
 * are mirror images; `chart` looks almost straight down.
 */
export function windFixedDirection(view: "course" | "turn" | "chart", state: YachtState) {
  const heading = state.heading ?? 90;
  const from = state.wind?.from ?? heading;
  const bearing = (from + 180 + (view === "course" ? 30 : 0) - heading) * Math.PI / 180;
  const height = view === "chart" ? 3.2 : view === "turn" ? 1.15 : 0.95;
  return new Vector3(Math.cos(bearing), height, Math.sin(bearing));
}

/** Close-ups of the deck gear the sail lessons name (deck-gear.ts), on the leeward side. */
export function fitGearCamera(view: "lead" | "winch", side: number, aspect: number) {
  const points = view === "lead"
    ? [[2.2, 2.55, 1.25], [1.0, 2.2, 1.0], [-0.85, 2.24, 1.0], [1.6, 2.19, 1.0], [0.4, 2.19, 1.0]]
    : [[-3.4, 1.29, 1.15], [-3.0, 1.08, 0.78], [-0.85, 2.215, 1.0], [-3.7, 1.3, 1.3]];
  const box = new Box3().setFromPoints(points.map(([x, y, z]) => new Vector3(x, y, z * side))).expandByScalar(view === "lead" ? 0.35 : 0.3);
  // From above the leeward side, outboard of the boom, so the main hides neither the car nor the stopper.
  const direction = view === "lead" ? new Vector3(-0.35, 0.75, side) : new Vector3(-0.7, 0.75, side * 0.85);
  return fitCamera(box.min, box.max, direction, aspect, YACHT_CAMERA_FOV, 1.05);
}

/**
 * Close-ups that follow the boom and the heel (lesson pictures, audit 2026-11-28 finding 3):
 * `boom` frames the boom from the mast foot to the clew, from windward and a little aft, so the
 * outhaul is in front of the mainsail; `vang` the mast foot and the first metres of the boom, low
 * from windward, so the vang's tackle shows under the boom; `helm` frames the wheel and the cockpit from
 * astern and above the windward quarter, so the heel and the wheel's turn are both visible.
 */
export function fitRigCamera(view: "boom" | "vang" | "helm", state: YachtState, aspect: number) {
  const side = Math.sign(state.boomAngle) || 1;
  const heel = state.heel * Math.PI / 180;
  const pose = state.mainTrim?.pose ?? { yaw: Math.max(-85, Math.min(85, state.boomAngle)), rise: 0 };
  const raw = view === "boom"
    ? [toGlb(boomPoint(pose, 0, 0)), toGlb(boomPoint(pose, 1.65, -0.1)), toGlb(boomPoint(pose, 5.1, 0)), [0.3, 2.25, 0], [0.3, 3.6, 0]]
    : view === "vang"
    ? [toGlb(boomPoint(pose, 0, 0)), toGlb(boomPoint(pose, 1.65, -0.1)), toGlb(boomPoint(pose, 2.4, 0)), [0.3, 2.2, 0], [0.3, 3.3, 0]]
    : [[-4.3, 2.86, 0], [-4.3, 1.72, 0], [-4.3, 2.29, 0.6], [-4.3, 2.29, -0.6], [-5.6, 1.25, 1.5], [-5.6, 1.25, -1.5], [-2.9, 1.55, 1.6], [-2.9, 1.55, -1.6]];
  const points = raw.map(([x, y, z]) => new Vector3(x, y, z).applyAxisAngle(new Vector3(1, 0, 0), heel));
  const box = new Box3().setFromPoints(points).expandByScalar(view === "helm" ? 0.2 : 0.35);
  const direction = view === "boom" ? new Vector3(-0.35, 0.5, -side) : view === "vang" ? new Vector3(-0.3, 0.3, -side) : new Vector3(-1, 0.75, -side * 0.45);
  return fitCamera(box.min, box.max, direction, aspect, YACHT_CAMERA_FOV, 1.08);
}

export function fitMainsheetCamera(state: YachtState, aspect: number) {
  const trim = state.mainTrim ?? { pose: { yaw: state.boomAngle, rise: 0 }, traveler: 0 };
  const heel = state.heel * Math.PI / 180;
  const points = [...mainsheetPath(trim.pose, trim.traveler), travelerPoint(-.8), travelerPoint(.8)]
    .map(p => new Vector3(...toGlb(p)).applyAxisAngle(new Vector3(1, 0, 0), heel));
  const bounds = new Box3().setFromPoints(points).expandByScalar(.45);
  // View from inside/windward of the boom; the leeward view hides the tackle
  // behind the mainsail. Keep a little height to see the traveler track.
  return fitCamera(bounds.min, bounds.max, new Vector3(-.55, .35, -(Math.sign(state.boomAngle) || 1)), aspect, 42, 1.2);
}

/** Fit the projected corners, including depth, instead of guessing a distance. */
export function fitCamera(
  min: Vector3, max: Vector3, direction: Vector3, aspect: number, fov: number,
  padding = 1.18,
  points?: Vector3[],
) {
  const target = min.clone().add(max).multiplyScalar(0.5);
  const forward = direction.clone().normalize();
  const worldUp = Math.abs(forward.y) > 0.999 ? new Vector3(0, 0, -1) : new Vector3(0, 1, 0);
  const right = new Vector3().crossVectors(worldUp, forward).normalize();
  const up = new Vector3().crossVectors(forward, right).normalize();
  const tanV = Math.tan(fov * Math.PI / 360);
  const tanH = tanV * Math.max(0.2, aspect);
  let distance = 1;
  const corners = points ?? [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => new Vector3(x, y, z))));
  for (const corner of corners) {
    const point = corner.clone().sub(target);
    distance = Math.max(distance,
      Math.abs(point.dot(right)) * padding / tanH + point.dot(forward),
      Math.abs(point.dot(up)) * padding / tanV + point.dot(forward));
  }
  return { target, position: forward.multiplyScalar(distance).add(target) };
}

/** Inspect the working middle sections from the loaded side of this sail. */
export function fitSailCamera(kind: SailKind, state: YachtState, aspect: number) {
  const angle = (kind === "main" ? state.boomAngle : state.jibAngle) * Math.PI / 180;
  const side = Math.sign(angle) || 1;
  const rotation = new Quaternion().setFromAxisAngle(kind === "main" ? new Vector3(0, 1, 0) : FORESTAY_AXIS, angle);
  const origin = kind === "main" ? new Vector3(.3, 2.74, 0) : new Vector3(6.3, 1.5, 0);
  const offset = kind === "main" ? new Vector3(.1, -.04, 0) : new Vector3();
  const shape = { ...(kind === "jib" ? state.jibShape ?? state : state), boomRise: kind === "main" ? state.mainTrim?.pose.rise : 0, reef: kind === "main" ? state.reef : 0, side, time: 0 };
  const points = [0, .5, 1].flatMap(u => [.12, .4, .7].map(v =>
    sailPoint(kind, u, v, shape, new Vector3()).add(offset).applyQuaternion(rotation).add(origin)));
  const bounds = new Box3().setFromPoints(points);
  const direction = new Vector3(-.65, .15, side).applyQuaternion(rotation);
  return fitCamera(bounds.min, bounds.max, direction, aspect, 42, 1.18, points);
}
