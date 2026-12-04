// The harbour scene of Settings > Ads (owner 2026-12-01/02): its camera views, its
// ad surfaces and how surfaces add up to the six places the meter lists. Pure data,
// so the scene, the overlay and the tests read one plan.

/** Every ad surface in the harbour. A surface counts its own views. */
export const HARBOUR_SURFACES = [
  "bridge", "bus-bridge", "billboard", "shop", "gelato", "bus-quay", "cafe", "flag-north", "flag-south", "kiosk",
] as const;
export type HarbourSurfaceId = typeof HARBOUR_SURFACES[number];

export const HARBOUR_PLACES = ["bridge", "billboard", "shops", "cafe", "bus", "kiosk"] as const;
export type HarbourPlaceId = typeof HARBOUR_PLACES[number];

/** Which place each surface belongs to: the meter shows places, not every flag. */
export const SURFACE_PLACE: Readonly<Record<HarbourSurfaceId, HarbourPlaceId>> = {
  bridge: "bridge",
  "bus-bridge": "bus",
  billboard: "billboard",
  shop: "shops",
  gelato: "shops",
  "bus-quay": "bus",
  cafe: "cafe",
  "flag-north": "cafe",
  "flag-south": "cafe",
  kiosk: "kiosk",
};

/** The billboard is 16:9 like the in-game place 640x360, so it is the one surface the SSP may fill. */
export const SSP_SURFACE: HarbourSurfaceId = "billboard";

export const HARBOUR_VIEWS = ["approach", "bridge", "town", "promenade"] as const;
export type HarbourViewId = typeof HARBOUR_VIEWS[number];

export type Vec3 = readonly [number, number, number];
export interface HarbourPose {
  /** Where the waterfront stands along the course, metres; the yacht stays at the origin. */
  readonly shift: number;
  readonly position: Vec3;
  readonly target: Vec3;
  readonly fov: number;
}

/**
 * Four views, frame of the 3D lab: the yacht sails east (+x), +z is starboard, the waterfront
 * faces the arriving boat. The approach and the bridge are the concept's (canvas 2026-12-01);
 * the town and the promenade come close enough for every place to pass the 1.5% rule
 * on an upright phone, whose narrow frame sees only about 34 degrees across.
 */
export const HARBOUR_POSES: Readonly<Record<HarbourViewId, HarbourPose>> = {
  approach: { shift: -45, position: [-45, 13, -6], target: [150, 10, 8], fov: 50 },
  bridge: { shift: -85, position: [-55, 4.5, 5], target: [25, 24, 0], fov: 56 },
  town: { shift: 0, position: [214, 8, 4], target: [264, 18, -22], fov: 60 },
  promenade: { shift: 0, position: [216, 5, 4], target: [240, 4, 0], fov: 60 },
};

/** The sponsored race starts on the approach, with the start line between the yacht and the bridge. */
export const SPONSORED_POSE: HarbourPose = { shift: -45, position: [-40, 11, -9], target: [120, 6, 6], fov: 52 };

export const TRANSITION_MS = 1200;

/**
 * The free camera (owner 2026-12-02: turn and zoom the harbour at will). One finger turns
 * around the point looked at, two fingers zoom and move; the views are starting shots.
 * The point looked at stays over the harbour, so the scene cannot be lost.
 */
export const FREE_CAMERA = {
  minDistance: 3,
  maxDistance: 350,
  /** Where the point looked at may go, metres, in the frame of the lab (before the waterfront's shift). */
  bounds: { x: [-180, 460], y: [0, 70], z: [-220, 220] },
} as const;

/** The move that brings the point looked at back inside FREE_CAMERA.bounds; apply it to the camera and the point alike. */
export function keepInHarbour(target: Vec3): Vec3 {
  const { bounds } = FREE_CAMERA;
  const back = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value)) - value;
  return [back(target[0], bounds.x), back(target[1], bounds.y), back(target[2], bounds.z)];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** Ease in and out, 0..1. */
export const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

/** The camera between two views; `t` is the share of the transition already done. */
export function blendPose(from: HarbourPose, to: HarbourPose, t: number): HarbourPose {
  const k = ease(t);
  return { shift: lerp(from.shift, to.shift, k), position: lerp3(from.position, to.position, k), target: lerp3(from.target, to.target, k), fov: lerp(from.fov, to.fov, k) };
}

/** What the meter says about one surface after a sample. */
export type SurfaceStatus = "counted" | "viewable" | "out";
export interface SurfaceReading {
  readonly id: HarbourSurfaceId;
  readonly status: SurfaceStatus;
  /** Positive samples in a row, 0..5. */
  readonly streak: number;
  readonly visibleShare: number;
  readonly angleDeg: number;
  readonly occluded: number;
  readonly distance: number;
  /** True when the surface shows the SSP's ad, not our demo creative. */
  readonly ssp: boolean;
}
export interface PlaceReading {
  readonly id: HarbourPlaceId;
  readonly status: SurfaceStatus;
  readonly streak: number;
  /** The surface with the largest visible share, for the technical figures. */
  readonly lead: SurfaceReading | null;
  /** Surfaces of this place whose view was counted. */
  readonly counted: number;
  readonly surfaces: number;
}

const RANK: Record<SurfaceStatus, number> = { out: 0, viewable: 1, counted: 2 };

/** Six places from the surface readings: a place is as far as its best surface. */
export function placeReadings(readings: readonly SurfaceReading[]): PlaceReading[] {
  return HARBOUR_PLACES.map(id => {
    const own = readings.filter(reading => SURFACE_PLACE[reading.id] === id);
    const surfaces = HARBOUR_SURFACES.filter(surface => SURFACE_PLACE[surface] === id).length;
    let status: SurfaceStatus = "out";
    let streak = 0;
    let lead: SurfaceReading | null = null;
    for (const reading of own) {
      if (RANK[reading.status] > RANK[status]) status = reading.status;
      streak = Math.max(streak, reading.streak);
      if (!lead || reading.visibleShare > lead.visibleShare) lead = reading;
    }
    return { id, status, streak, lead, counted: own.filter(reading => reading.status === "counted").length, surfaces };
  });
}
