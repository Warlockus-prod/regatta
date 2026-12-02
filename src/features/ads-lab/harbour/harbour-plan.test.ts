import { describe, expect, it } from "vitest";
import { CREATIVE_SIZES } from "./creatives";
import { creativeCopy, harbourCopy } from "./copy";
import { HARBOUR_PLACES, HARBOUR_POSES, HARBOUR_SURFACES, HARBOUR_VIEWS, FREE_CAMERA, SPONSORED_POSE, SSP_SURFACE, SURFACE_PLACE, blendPose, ease, keepInHarbour, placeReadings, type SurfaceReading } from "./harbour-plan";

const reading = (id: SurfaceReading["id"], patch: Partial<SurfaceReading> = {}): SurfaceReading => ({
  id, status: "out", streak: 0, visibleShare: 0, angleDeg: 0, occluded: 0, distance: 50, ssp: false, ...patch,
});

describe("harbour plan", () => {
  it("puts every surface in one of the six places, and every place has a surface", () => {
    expect(HARBOUR_PLACES).toHaveLength(6);
    for (const surface of HARBOUR_SURFACES) expect(HARBOUR_PLACES).toContain(SURFACE_PLACE[surface]);
    for (const place of HARBOUR_PLACES) expect(HARBOUR_SURFACES.some(surface => SURFACE_PLACE[surface] === place)).toBe(true);
  });

  it("lets the SSP fill only the billboard, whose 16:9 matches the 640x360 in-game place", () => {
    expect(SSP_SURFACE).toBe("billboard");
    const { width, height } = CREATIVE_SIZES.billboard;
    expect(width / height).toBeCloseTo(640 / 360, 6);
  });

  it("lets the free camera start from every view and keeps its point of interest over the harbour", () => {
    for (const pose of [...HARBOUR_VIEWS.map(view => HARBOUR_POSES[view]), SPONSORED_POSE]) {
      // Every shot is a legal free camera state: nothing jumps when the finger first moves.
      expect(keepInHarbour(pose.target)).toEqual([0, 0, 0]);
      const distance = Math.hypot(...pose.position.map((value, i) => value - pose.target[i]));
      expect(distance).toBeGreaterThanOrEqual(FREE_CAMERA.minDistance);
      expect(distance).toBeLessThanOrEqual(FREE_CAMERA.maxDistance);
    }
    // Panned far out to sea or under the water, the point comes back to the edge.
    expect(keepInHarbour([900, -5, 0])).toEqual([460 - 900, 5, 0]);
    expect(keepInHarbour([0, 10, -400])).toEqual([0, 0, 180]);
  });

  it("has a pose for each view, with the camera away from the target and a sane lens", () => {
    for (const pose of [...HARBOUR_VIEWS.map(view => HARBOUR_POSES[view]), SPONSORED_POSE]) {
      const [x, y, z] = pose.position;
      const [tx, ty, tz] = pose.target;
      expect(Math.hypot(tx - x, ty - y, tz - z)).toBeGreaterThan(10);
      expect(y).toBeGreaterThan(1); // Above the water.
      expect(pose.fov).toBeGreaterThanOrEqual(40);
      expect(pose.fov).toBeLessThanOrEqual(70);
    }
  });

  it("moves between two views from the first pose to the second, eased", () => {
    const from = HARBOUR_POSES.approach, to = HARBOUR_POSES.town;
    expect(blendPose(from, to, 0)).toEqual(from);
    expect(blendPose(from, to, 1)).toEqual({ ...to, position: [...to.position], target: [...to.target] });
    const half = blendPose(from, to, 0.5);
    expect(half.shift).toBeCloseTo((from.shift + to.shift) / 2, 6);
    expect(ease(-1)).toBe(0);
    expect(ease(2)).toBe(1);
    expect(ease(0.25)).toBeLessThan(0.25);
    expect(ease(0.75)).toBeGreaterThan(0.75);
  });

  it("shows a place as far as its best surface: counted, then in view, then not seen", () => {
    const places = placeReadings([
      reading("bus-bridge", { status: "viewable", streak: 3, visibleShare: 0.02 }),
      reading("bus-quay", { status: "counted", streak: 5, visibleShare: 0.01 }),
      reading("shop", { status: "viewable", streak: 2, visibleShare: 0.03 }),
      reading("gelato", { visibleShare: 0.001 }),
    ]);
    const bus = places.find(place => place.id === "bus")!;
    expect(bus).toMatchObject({ status: "counted", streak: 5, counted: 1, surfaces: 2 });
    expect(bus.lead?.id).toBe("bus-bridge");
    expect(places.find(place => place.id === "shops")).toMatchObject({ status: "viewable", streak: 2, counted: 0 });
    expect(places.find(place => place.id === "kiosk")).toMatchObject({ status: "out", lead: null, counted: 0, surfaces: 1 });
  });

  it("has every word in seven languages, with the project typography", () => {
    const dash = /[‒-―…“”„‘’]/;
    for (const [key, label] of Object.entries({ ...harbourCopy, ...creativeCopy })) {
      for (const lang of ["ru", "en", "pl", "es", "fr", "de", "it"] as const) {
        expect(label[lang], `${key}.${lang}`).toBeTruthy();
        expect(dash.test(label[lang]), `${key}.${lang}`).toBe(false);
      }
    }
    for (const view of HARBOUR_VIEWS) {
      expect(harbourCopy[view]).toBeDefined();
      expect(harbourCopy[`${view}Text`]).toBeDefined();
    }
  });
});
