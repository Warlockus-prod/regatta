import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { sailPoint, type SailShape } from "./geometry";
import { BATTENS, battenPoints, createSailDetails, TELLTALE_LENGTH, TELLTALES, telltaleLift, telltalePoints } from "./details";

const base: SailShape = { camber: 0.6, twist: 0.4, luff: 0, reef: 0, side: 1, time: 0.7, fill: 1, airSpeed: 12 };
const tip = (points: THREE.Vector3[]) => points[points.length - 1].clone().sub(points[0]);

describe("telltales tell the trim the coach tells", () => {
  it("stream aft along the sail when the flow is attached", () => {
    for (const kind of ["main", "jib"] as const) for (const spec of TELLTALES[kind]) for (const side of [1, -1]) {
      const run = tip(telltalePoints(spec, { ...base, side }, 0));
      // Aft is -X in the sail frame; a streaming telltale only follows the
      // chord's own rise (the jib foot climbs to a raised clew).
      expect(run.x).toBeLessThan(-0.6 * TELLTALE_LENGTH);
      expect(Math.abs(run.y)).toBeLessThan(0.35 * TELLTALE_LENGTH);
    }
  });
  it("lift on the windward face when the sail luffs, on the leeward face when it stalls", () => {
    expect(telltaleLift(-1, 1, 0)).toBe(1);
    expect(telltaleLift(1, 0, 1)).toBe(1);
    expect(telltaleLift(1, 0, 0)).toBe(0);
    expect(telltaleLift(-1, 0, 1)).toBe(0);
    const windward = TELLTALES.jib.find((s) => s.face === -1)!;
    const leeward = TELLTALES.jib.find((s) => s.face === 1)!;
    const luffing = { ...base, luff: 1 };
    expect(tip(telltalePoints(windward, luffing, 0)).y).toBeGreaterThan(0.5 * TELLTALE_LENGTH);
    expect(tip(telltalePoints(leeward, base, 1)).y).toBeGreaterThan(0.5 * TELLTALE_LENGTH);
    // Leech streamers curl to leeward behind a stalled main.
    const streamer = TELLTALES.main.find((s) => s.face === 0)!;
    for (const side of [1, -1]) expect(Math.sign(tip(telltalePoints(streamer, { ...base, side }, 1)).z)).toBe(side);
  });
  it("hang from the cloth itself: each root sits on its face of the deforming sail", () => {
    for (const kind of ["main", "jib"] as const) for (const spec of TELLTALES[kind]) for (const luff of [0, 1]) {
      const shape = { ...base, luff, time: 2.3 };
      const root = telltalePoints(spec, shape, 0)[0];
      const surface = sailPoint(kind, spec.u, spec.v, shape, new THREE.Vector3());
      expect(root.distanceTo(surface)).toBeLessThan(0.03);
    }
  });
  it("keeps battens on the mainsail surface from their pocket to the leech", () => {
    for (const batten of BATTENS) for (const face of [1, -1] as const) {
      const points = battenPoints(batten.v, batten.from, base, face);
      const leech = sailPoint("main", 1, batten.v, base, new THREE.Vector3());
      expect(points[points.length - 1].distanceTo(leech)).toBeLessThan(0.1);
      expect(Math.abs(points[0].z - sailPoint("main", batten.from, batten.v, base, new THREE.Vector3()).z)).toBeLessThan(0.02);
    }
  });
  it("writes finite ribbons for every telltale and batten in one mesh per sail", () => {
    for (const kind of ["main", "jib"] as const) {
      const details = createSailDetails(kind);
      details.update({ ...base, luff: 0.5 }, 0.5);
      const position = details.mesh.geometry.getAttribute("position");
      for (let i = 0; i < position.count; i++) expect(Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i))).toBe(true);
      details.dispose();
    }
  });
});
