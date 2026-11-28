import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { createRopeLines, ropeSag, sagPoints } from "./rope";
import { JIB_SHEET_ROUTE, writeSheets } from "./Yacht";

describe("ropes", () => {
  it("hang between their ends and stay straight when loaded", () => {
    const a = new THREE.Vector3(0, 2, 0), b = new THREE.Vector3(4, 2, 0);
    const points = sagPoints(a, b, ropeSag(4, 1), 6);
    expect(points[0]).toEqual(a);
    expect(points[6]).toEqual(b);
    expect(points[3].y).toBeLessThan(2 - 0.3);
    expect(ropeSag(4, 0)).toBeLessThan(0.05);
  });
  it("draws the jib sheets to the leeward winch and lazily across the roof to windward", () => {
    const rope = createRopeLines("test", 40, "#fff", 2);
    const clew = new THREE.Vector3(2, 2.55, 1.2);
    for (const lee of [1, -1]) {
      writeSheets(rope, clew, lee, 1, null);
      const start = rope.object.geometry.getAttribute("instanceStart");
      const end = rope.object.geometry.getAttribute("instanceEnd");
      const count = rope.count();
      expect(count).toBeGreaterThan(8);
      const ends: THREE.Vector3[] = [];
      for (let i = 0; i < count; i++) {
        ends.push(new THREE.Vector3(end.getX(i), end.getY(i), end.getZ(i)));
        // Every span clears the coachroof (top 2.18 m over x -0.9..3.7, |z| < 1.15).
        for (const attr of [start, end]) {
          const x = attr.getX(i), y = attr.getY(i), z = attr.getZ(i);
          if (x > -0.9 && x < 3.7 && Math.abs(z) < 1.15) expect(y).toBeGreaterThan(2.18);
        }
      }
      const winch = (side: number) => new THREE.Vector3(JIB_SHEET_ROUTE.winch[0], JIB_SHEET_ROUTE.winch[1], JIB_SHEET_ROUTE.winch[2] * side);
      expect(ends.some((p) => p.distanceTo(winch(lee)) < 1e-6)).toBe(true);
      expect(ends.some((p) => p.distanceTo(winch(-lee)) < 1e-6)).toBe(true);
    }
    rope.dispose();
  });
  it("adds the two mainsheet spans of a light yacht and keeps them finite at any boom angle", () => {
    const rope = createRopeLines("test", 40, "#fff", 2);
    const clew = new THREE.Vector3(2, 2.55, 0.5);
    writeSheets(rope, clew, 1, 1, null);
    const without = rope.count();
    for (const yaw of [-120, -40, 0, 40, 120]) {
      writeSheets(rope, clew, 1, 1, { yaw });
      expect(rope.count()).toBe(without + 2);
    }
    rope.dispose();
  });
});
