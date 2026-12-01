import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { createDeckGear, DECK_GEAR, winchWrapPoints } from "./deck-gear";

describe("deck gear the sail lessons point at", () => {
  it("runs the main halyard outside the mast and over the coachroof to its clutch", () => {
    const [head, ...rest] = DECK_GEAR.halyard;
    expect(head[1]).toBeGreaterThan(19);
    for (const [x, y, z] of DECK_GEAR.halyard) {
      // The mast stands at x 0.3 with a radius of 0.13 from y 1.2 to 19.9.
      if (y > 2.4) expect(Math.hypot(x - 0.3, z)).toBeGreaterThan(0.13);
      expect(y).toBeGreaterThan(2.18);
    }
    expect(rest.some(([x, y, z]) => x === DECK_GEAR.clutch[0] && Math.abs(y - DECK_GEAR.clutch[1]) < 0.05 && z === DECK_GEAR.clutch[2])).toBe(true);
  });
  it("wraps a sheet clockwise round the drum, starting on the side it comes from", () => {
    for (const side of [1, -1]) {
      const from = new THREE.Vector3(-0.85, 2.24, 1.0 * side);
      const points = winchWrapPoints(side, from, 3);
      const [cx, , cz] = DECK_GEAR.winch.centre;
      for (const p of points) expect(Math.hypot(p.x - cx, p.z - cz * side)).toBeCloseTo(DECK_GEAR.winch.radius, 6);
      // The first point faces the incoming sheet (forward of the drum).
      expect(points[0].x).toBeGreaterThan(cx);
      expect(points[points.length - 1].y).toBeGreaterThan(points[0].y);
    }
  });
  it("draws one camera-facing ring of 40 segments per highlighted spot", () => {
    const gear = createDeckGear(false);
    const spot = gear.spot("winch", 1, new THREE.Vector3())!;
    expect(spot.at.z).toBeGreaterThan(1);
    expect(gear.spot("winch", -1, new THREE.Vector3())!.at.z).toBeLessThan(-1);
    gear.ring([spot, gear.spot("clutch", 1, new THREE.Vector3())!], new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
    const ring = gear.group.getObjectByName("Highlight_Ring") as THREE.Mesh<THREE.InstancedBufferGeometry>;
    expect(ring.geometry.instanceCount).toBe(80);
    expect(gear.spot("halyard", 1, new THREE.Vector3())).toBeNull();
    gear.dispose();
  });
});
