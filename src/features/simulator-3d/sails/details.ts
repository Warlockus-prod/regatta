import * as THREE from "three";
import { sailPoint, type SailKind, type SailShape } from "./geometry";

// Telltales and battens drawn on the deforming cloth. The exported GLB has no
// such parts; rigid ones would float off a sail that changes shape. Every
// point here comes from sailPoint(), the same surface the sail mesh uses.
//
// Telltale contract (what a sailor reads from them):
// - flow attached: every telltale streams aft along the sail;
// - sail luffing (too eased or too high): the WINDWARD luff telltales lift;
// - sail stalled (sheeted too hard): the LEEWARD telltales lift and the
//   leech streamers curl behind the leech.

/** face: +1 leeward face, -1 windward face, 0 a streamer on the leech. */
export interface TelltaleSpec { kind: SailKind; u: number; v: number; face: 1 | -1 | 0 }

const JIB_ROWS = [0.25, 0.5, 0.75];
const MAIN_LEECH_ROWS = [0.32, 0.56, 0.8];
export const TELLTALES: Record<SailKind, readonly TelltaleSpec[]> = {
  jib: JIB_ROWS.flatMap((v) => [{ kind: "jib", u: 0.14, v, face: 1 }, { kind: "jib", u: 0.14, v, face: -1 }] as const),
  main: [
    ...MAIN_LEECH_ROWS.map((v) => ({ kind: "main", u: 1, v, face: 0 }) as const),
    ...[0.45, 0.7].flatMap((v) => [{ kind: "main", u: 0.16, v, face: 1 }, { kind: "main", u: 0.16, v, face: -1 }] as const),
  ],
};
/** Battens: rows on the mainsail, from `from` along the chord to the leech. */
export const BATTENS: readonly { v: number; from: number }[] = [
  { v: 0.2, from: 0.78 }, { v: 0.4, from: 0.74 }, { v: 0.6, from: 0.66 }, { v: 0.8, from: 0.45 },
];

export const TELLTALE_LENGTH = 0.5;
const TELLTALE_WIDTH = 0.09;
const TELLTALE_POINTS = 5;
const BATTEN_WIDTH = 0.06;
const BATTEN_POINTS = 6;
const FACE_OFFSET = 0.025;

/** How far a telltale is lifted off its streaming line, 0..1. */
export function telltaleLift(face: TelltaleSpec["face"], luff: number, stall: number) {
  const l = THREE.MathUtils.clamp(luff, 0, 1), s = THREE.MathUtils.clamp(stall, 0, 1);
  return face === -1 ? l : face === 1 ? Math.max(s, l * 0.35) : s;
}

const a = new THREE.Vector3(), b = new THREE.Vector3(), aft = new THREE.Vector3(), dir = new THREE.Vector3();
const across = new THREE.Vector3(), lateral = new THREE.Vector3();

/** The telltale as a polyline from its root, in sail-local coordinates.
 * Sail local frame: +X forward (luff at x = 0, leech aft), +Y up, the draft
 * on the lee side is +Z * shape.side. */
export function telltalePoints(spec: TelltaleSpec, shape: SailShape, stall: number, out: THREE.Vector3[] = []) {
  const { kind, u, v, face } = spec;
  const leech = face === 0;
  sailPoint(kind, leech ? 0.96 : u, v, shape, a);
  sailPoint(kind, leech ? 1 : Math.min(1, u + 0.04), v, shape, b);
  aft.subVectors(b, a).normalize();
  const root = leech ? b : a;
  const lee = shape.side >= 0 ? 1 : -1;
  // Faces sit just off the cloth on their side; a leech streamer starts on the leech.
  const rootZ = root.z + (face === 0 ? 0 : face * lee * FACE_OFFSET);
  const lift = telltaleLift(face, shape.luff, stall);
  // Lifted: up and away from the face (windward lifts to windward, leeward curls to leeward).
  const awaySide = face === 0 ? lee : face * lee;
  dir.copy(aft).multiplyScalar(1 - 0.75 * lift);
  dir.y += 0.85 * lift;
  dir.z += 0.45 * lift * awaySide;
  dir.normalize();
  lateral.set(0, 0, 1).addScaledVector(dir, -dir.z).normalize();
  const rate = 9 + 14 * lift;
  const phase = u * 7 + v * 13 + face * 2;
  out.length = TELLTALE_POINTS;
  for (let i = 0; i < TELLTALE_POINTS; i++) {
    const s = i / (TELLTALE_POINTS - 1);
    const wave = Math.sin(shape.time * rate + phase - s * 4) * s * (0.015 + 0.09 * lift);
    const p = out[i] ?? new THREE.Vector3();
    p.set(root.x, root.y, rootZ).addScaledVector(dir, TELLTALE_LENGTH * s).addScaledVector(lateral, wave);
    // Gravity on a slack ribbon when nothing pulls it.
    p.y -= 0.06 * s * s * lift;
    out[i] = p;
  }
  return out;
}

/** A batten as a polyline on the cloth surface, offset to one face. */
export function battenPoints(v: number, from: number, shape: SailShape, face: 1 | -1, out: THREE.Vector3[] = []) {
  const lee = shape.side >= 0 ? 1 : -1;
  out.length = BATTEN_POINTS;
  for (let i = 0; i < BATTEN_POINTS; i++) {
    const u = from + (1 - from) * (i / (BATTEN_POINTS - 1)) * 0.985;
    const p = sailPoint("main", u, v, shape, out[i] ?? new THREE.Vector3());
    p.z += face * lee * 0.012;
    out[i] = p;
  }
  return out;
}

const PORT = new THREE.Color("#d8392b"), STARBOARD = new THREE.Color("#1f9d55"), LEECH = new THREE.Color("#e2622f");
const BATTEN = new THREE.Color("#aab4b8");

/** One mesh of ribbons per sail: its telltales and (main) battens. Vertex
 * colours, unlit, so a telltale reads on a sunlit or a shaded sail. */
export function createSailDetails(kind: SailKind) {
  const telltales = TELLTALES[kind];
  const battens = kind === "main" ? BATTENS.length * 2 : 0;
  const strips = telltales.length + battens;
  const pointsPerStrip = Math.max(TELLTALE_POINTS, BATTEN_POINTS);
  const vertices = strips * pointsPerStrip * 2;
  const position = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const color = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3);
  const index: number[] = [];
  for (let s = 0; s < strips; s++) for (let i = 0; i < pointsPerStrip - 1; i++) {
    const o = (s * pointsPerStrip + i) * 2;
    index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("color", color);
  geometry.setIndex(index);
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = kind === "main" ? "Sail_Details_Main" : "Sail_Details_Jib";
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  const points: THREE.Vector3[] = [];

  const writeStrip = (strip: number, line: readonly THREE.Vector3[], width: number, tint: THREE.Color) => {
    for (let i = 0; i < pointsPerStrip; i++) {
      const last = line.length - 1;
      const p = line[Math.min(i, last)];
      const q = line[Math.min(i + 1, last)];
      const r = line[Math.max(0, Math.min(i, last) - 1)];
      // Ribbon width lies parallel to the cloth (local Z is the sail normal),
      // across the line, so it shows its face from the side in every pose.
      across.subVectors(q, r);
      across.set(-across.y, across.x, 0);
      if (across.lengthSq() < 1e-10) across.set(0, 1, 0);
      across.normalize().multiplyScalar(width / 2);
      const o = (strip * pointsPerStrip + i) * 2;
      position.setXYZ(o, p.x - across.x, p.y - across.y, p.z - across.z);
      position.setXYZ(o + 1, p.x + across.x, p.y + across.y, p.z + across.z);
      color.setXYZ(o, tint.r, tint.g, tint.b);
      color.setXYZ(o + 1, tint.r, tint.g, tint.b);
    }
  };

  return {
    mesh,
    update(shape: SailShape, stall: number) {
      let strip = 0;
      const lee = shape.side >= 0 ? 1 : -1;
      for (const spec of telltales) {
        telltalePoints(spec, shape, stall, points);
        // Sail-local +Z is the starboard face: green there, red to port.
        const z = spec.face * lee;
        writeStrip(strip++, points, TELLTALE_WIDTH, spec.face === 0 ? LEECH : z > 0 ? STARBOARD : PORT);
      }
      if (kind === "main") for (const batten of BATTENS) for (const face of [1, -1] as const) {
        battenPoints(batten.v, batten.from, shape, face, points);
        writeStrip(strip++, points, BATTEN_WIDTH, BATTEN);
      }
      position.needsUpdate = true;
      color.needsUpdate = true;
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
