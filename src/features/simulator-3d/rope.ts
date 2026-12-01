import * as THREE from "three";
import { Line2NodeMaterial } from "three/webgpu";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 as LineSegments2Gpu } from "three/examples/jsm/lines/webgpu/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";

/** Rope colours. A sheet must read against a white sail, a teak deck and the
 * sea, so it is a warm braid colour, not the grey of a stay. */
export const ROPE_COLOR = { sheet: "#d9a63e", mainsheet: "#e9dfc0", vang: "#e8b96b" } as const;

/** Rope sag in metres for a span: a loaded sheet is almost straight, a lazy one hangs. */
export function ropeSag(span: number, slack: number) {
  return Math.min(1.2, span * (0.01 + 0.12 * THREE.MathUtils.clamp(slack, 0, 1)));
}

/** Points along a hanging span: straight chord plus a parabolic sag downwards. */
export function sagPoints(from: THREE.Vector3, to: THREE.Vector3, sag: number, pieces: number, out: THREE.Vector3[] = []) {
  out.length = pieces + 1;
  for (let i = 0; i <= pieces; i++) {
    const s = i / pieces;
    const p = out[i] ?? new THREE.Vector3();
    p.lerpVectors(from, to, s);
    p.y -= sag * 4 * s * (1 - s);
    out[i] = p;
  }
  return out;
}

export interface RopeLines {
  object: THREE.Mesh<LineSegmentsGeometry, THREE.Material>;
  begin(): void;
  segment(a: THREE.Vector3, b: THREE.Vector3): void;
  polyline(points: readonly THREE.Vector3[]): void;
  /** Number of segments written since begin(). */
  count(): number;
  end(): void;
  dispose(): void;
}

/** True for three's WebGPURenderer (also on its WebGL2 fallback): it renders
 * node materials only, so a ShaderMaterial such as LineMaterial draws nothing. */
export function isNodeRenderer(renderer: unknown) {
  return (renderer as { isWebGPURenderer?: boolean } | null)?.isWebGPURenderer === true;
}

/** Ropes drawn with a constant on-screen width (CSS pixels). A 1-pixel
 * GL line disappears on a phone; a real-size tube is thinner still from the
 * chase camera. One draw call for all ropes of one colour. `nodes` picks the
 * material family of the scene's renderer (see isNodeRenderer): the race and
 * the trainers run WebGPURenderer, the 3D race view and the harbour WebGL. */
export function createRopeLines(name: string, maxSegments: number, color: string, widthPx: number, nodes = false): RopeLines {
  const geometry = new LineSegmentsGeometry();
  const data = new Float32Array(maxSegments * 6);
  geometry.setPositions(data);
  const buffer = (geometry.getAttribute("instanceStart") as THREE.InterleavedBufferAttribute).data as THREE.InstancedInterleavedBuffer;
  // setPositions copies a plain array; keep writing into the buffer it owns.
  const store = buffer.array as Float32Array;
  buffer.setUsage(THREE.DynamicDrawUsage);
  const material = nodes
    ? new Line2NodeMaterial({ color, linewidth: widthPx, worldUnits: false })
    : new LineMaterial({ color, linewidth: widthPx, worldUnits: false });
  const object: THREE.Mesh<LineSegmentsGeometry, THREE.Material> = nodes
    ? new LineSegments2Gpu(geometry, material as Line2NodeMaterial)
    : new LineSegments2(geometry, material as LineMaterial);
  object.name = name;
  object.frustumCulled = false;
  let written = 0;
  const rope: RopeLines = {
    object,
    begin() { written = 0; },
    segment(a, b) {
      if (written >= maxSegments) return;
      const i = written * 6;
      store[i] = a.x; store[i + 1] = a.y; store[i + 2] = a.z;
      store[i + 3] = b.x; store[i + 4] = b.y; store[i + 5] = b.z;
      written++;
    },
    polyline(points) { for (let i = 1; i < points.length; i++) rope.segment(points[i - 1], points[i]); },
    count: () => written,
    end() { geometry.instanceCount = written; buffer.needsUpdate = true; },
    dispose() { geometry.dispose(); material.dispose(); },
  };
  return rope;
}
