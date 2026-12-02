import { Matrix3, Raycaster, Vector3, Vector4, type Camera, type Intersection, type Material, type Mesh, type Object3D } from "three";
import { boardSample, frameShare, type BoardSample, type Vec3, type Vec4 } from "./board-viewability";

// One measurement of an ad surface in the 3D scene, shared by the floating board
// and the harbour (owner 2026-12-02): the plane's corners projected to the screen,
// its angle to the screen and raycast occlusion. The verdict itself is the pure
// board-viewability.ts; this file only reads the scene.

const COLUMNS = 5;
const ROWS = 3;

/** Occlusion state of one surface: a 5 x 3 grid of rays, one row refreshed per sample. */
export interface SurfaceProbe { blocked: boolean[]; cursor: number }
export const createProbe = (): SurfaceProbe => ({ blocked: new Array<boolean>(COLUMNS * ROWS).fill(false), cursor: 0 });

export interface SurfaceMeasure extends BoardSample {
  /** Metres from the camera to the surface's centre. */
  readonly distance: number;
  /** The surface's bounding box on the canvas, CSS pixels. */
  readonly pixels: readonly [number, number];
}

/**
 * Water, sky, wake and shadows never hide a surface, and neither do ropes: rigging and
 * sheets are LineSegments2 (isMesh too), a few pixels wide, so a ray that grazes one
 * would wrongly mark a whole cell of the grid as hidden.
 */
export function isOccluder(mesh: Mesh): boolean {
  if ((mesh as Mesh & { isLineSegments2?: boolean }).isLineSegments2) return false;
  const material = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as Material & { isMeshBasicNodeMaterial?: boolean };
  return !material.transparent && !material.isMeshBasicNodeMaterial;
}

function shown(object: Object3D | null): boolean {
  for (let node = object; node; node = node.parent) if (!node.visible) return false;
  return true;
}

/** The opaque meshes of the scene, without the subtrees in `own` (a board's posts and pontoon). */
export function listOccluders(scene: Object3D, own: readonly Object3D[] = []): Mesh[] {
  const out: Mesh[] = [];
  scene.traverse(node => {
    const mesh = node as Mesh;
    if (!mesh.isMesh || !isOccluder(mesh)) return;
    for (let owner: Object3D | null = mesh; owner; owner = owner.parent) if (own.includes(owner)) return;
    out.push(mesh);
  });
  return out;
}

const tools = { raycaster: new Raycaster(), origin: new Vector3(), target: new Vector3(), normal: new Vector3(), right: new Vector3(), center: new Vector3(), corner: new Vector4(), matrix: new Matrix3(), direction: new Vector3(), hits: [] as Intersection[] };

/**
 * Measures a `width` x `height` plane (a PlaneGeometry centred on its mesh). Rays are cast
 * only while some of the plane is in frame: off screen the verdict is "frame" anyway.
 */
export function measureSurface({ plane, width, height, camera, viewport, occluders, probe, imageReady }: {
  plane: Mesh;
  width: number;
  height: number;
  camera: Camera;
  viewport: { width: number; height: number };
  occluders: readonly Mesh[];
  probe: SurfaceProbe;
  imageReady: boolean;
}): SurfaceMeasure {
  const { raycaster, origin, target, normal, right, center, corner, matrix, direction, hits } = tools;
  plane.updateWorldMatrix(true, false);
  const corners: Vec4[] = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([x, y]) => {
    corner.set(x * width, y * height, 0, 1).applyMatrix4(plane.matrixWorld).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
    return [corner.x, corner.y, corner.z, corner.w] as const;
  });
  let left = Infinity, rightEdge = -Infinity, bottom = Infinity, top = -Infinity;
  for (const c of corners) if (c[3] > 0) {
    left = Math.min(left, c[0] / c[3]); rightEdge = Math.max(rightEdge, c[0] / c[3]);
    bottom = Math.min(bottom, c[1] / c[3]); top = Math.max(top, c[1] / c[3]);
  }
  const pixels: readonly [number, number] = rightEdge > left
    ? [(Math.min(1, rightEdge) - Math.max(-1, left)) / 2 * viewport.width, (Math.min(1, top) - Math.max(-1, bottom)) / 2 * viewport.height]
    : [0, 0];

  // One row of rays per sample keeps this cheap: the whole face is refreshed every 600 ms.
  if (frameShare(corners) > 0) {
    origin.setFromMatrixPosition(camera.matrixWorld);
    const row = Math.floor(probe.cursor / COLUMNS);
    for (let column = 0; column < COLUMNS; column++) {
      target.set(((column + .5) / COLUMNS - .5) * width, ((row + .5) / ROWS - .5) * height, 0).applyMatrix4(plane.matrixWorld);
      const distance = target.distanceTo(origin);
      raycaster.set(origin, direction.subVectors(target, origin).normalize());
      raycaster.near = .01; raycaster.far = Math.max(.02, distance - .2);
      // Screen-space objects (lines, sprites) need the camera to raycast; without it
      // three.js throws and the whole measurement stops (1.7.6 (96) check, 2026-12-02).
      raycaster.camera = camera;
      hits.length = 0;
      raycaster.intersectObjects(occluders as Mesh[], false, hits);
      probe.blocked[row * COLUMNS + column] = hits.some(hit => hit.object !== plane && shown(hit.object));
    }
    probe.cursor = (probe.cursor + COLUMNS) % probe.blocked.length;
  }
  const occluded = probe.blocked.filter(Boolean).length / probe.blocked.length;

  matrix.setFromMatrix4(camera.matrixWorldInverse.clone().multiply(plane.matrixWorld));
  normal.set(0, 0, 1).applyMatrix3(matrix).normalize();
  right.set(1, 0, 0).applyMatrix3(matrix).normalize();
  center.setFromMatrixPosition(plane.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
  const screen = typeof window !== "undefined" ? window.screen : null;
  const screenArea = screen && screen.width > 0 && screen.height > 0 ? screen.width * screen.height : viewport.width * viewport.height;
  const sample = boardSample({
    corners, center: center.toArray() as unknown as Vec3, normal: normal.toArray() as unknown as Vec3, right: right.toArray() as unknown as Vec3,
    canvasShare: (viewport.width * viewport.height) / Math.max(1, screenArea), occluded, imageReady,
    pageVisible: typeof document === "undefined" || document.visibilityState === "visible",
  });
  return { ...sample, distance: center.length(), pixels };
}
