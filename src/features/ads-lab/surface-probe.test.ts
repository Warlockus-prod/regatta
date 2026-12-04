import { describe, expect, it } from "vitest";
import { BoxGeometry, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene } from "three";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { createProbe, isOccluder, listOccluders, measureSurface, type SurfaceProbe } from "./surface-probe";

// A 4 x 2 m board 10 m in front of the camera, a rope between them (the yacht's rigging
// in the harbour), and optionally a box that really hides the board.
function stage({ box }: { box: boolean }) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 390 / 844, .1, 500);
  camera.position.set(0, 0, 0);
  camera.lookAt(0, 0, -10);
  camera.updateMatrixWorld(true);
  const plane = new Mesh(new PlaneGeometry(4, 2), new MeshStandardMaterial());
  plane.position.set(0, 0, -10);
  scene.add(plane);
  const rope = new LineSegments2(new LineSegmentsGeometry().setPositions([-3, 0, -5, 3, 0, -5, 0, -2, -5, 0, 2, -5]), new LineMaterial({ linewidth: 2 }));
  rope.computeLineDistances();
  scene.add(rope);
  if (box) { const wall = new Mesh(new BoxGeometry(8, 6, .5), new MeshStandardMaterial()); wall.position.set(0, 0, -6); scene.add(wall); }
  scene.updateMatrixWorld(true);
  return { scene, camera, plane, rope };
}

function measureFully(probe: SurfaceProbe, args: ReturnType<typeof stage>) {
  const occluders = listOccluders(args.scene, [args.plane]);
  let last;
  for (let i = 0; i < 3; i++) last = measureSurface({ plane: args.plane, width: 4, height: 2, camera: args.camera, viewport: { width: 390, height: 844 }, occluders, probe, imageReady: true });
  return last!;
}

describe("surface probe", () => {
  it("does not count ropes (LineSegments2) as occluders", () => {
    const { rope } = stage({ box: false });
    expect(rope.isMesh).toBe(true);
    expect(isOccluder(rope)).toBe(false);
  });

  it("measures a board behind the rigging without throwing, and the rope hides nothing", () => {
    const args = stage({ box: false });
    const probe = createProbe();
    expect(() => measureFully(probe, args)).not.toThrow();
    expect(probe.blocked.every(cell => !cell)).toBe(true);
  });

  it("still raycasts a screen-space line if one is passed as an occluder", () => {
    const args = stage({ box: false });
    const probe = createProbe();
    expect(() => measureSurface({ plane: args.plane, width: 4, height: 2, camera: args.camera, viewport: { width: 390, height: 844 }, occluders: [args.rope], probe, imageReady: true })).not.toThrow();
  });

  it("marks a board behind an opaque wall as hidden", () => {
    const args = stage({ box: true });
    const probe = createProbe();
    const sample = measureFully(probe, args);
    expect(probe.blocked.every(Boolean)).toBe(true);
    expect(sample.distance).toBeCloseTo(10, 5);
  });
});
