'use client';

import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { YACHT_MODEL_URL } from './config';
import { sampleWave } from './ocean/waves';
import type { YachtState } from './types';
import { FORESTAY_AXIS, sailPoint, createSailGeometry, updateSailGeometry, createSailSeams, updateSailSeams, type SailShape } from './sails/geometry';
import { createTrimRig } from "../sailing-lab/scene/trim-rig";
import { boomPoint, travelerPoint } from "../sailing-lab/rig/layout";
import { RIG_PASSPORT, toGlb } from "../sailing-lab/rig/passport";
import { observeYachtLoader } from "./yacht-loader-observer";
import { createRopeLines, isNodeRenderer, ROPE_COLOR, ropeSag, sagPoints, type RopeLines } from "./rope";
import { createSailDetails } from "./sails/details";
import { createDeckGear, winchWrapPoints, type HighlightId } from "./deck-gear";

// ============================================================================
// Yacht - drives a per-instance clone of the GLB from a shared rig-state ref.
//
// useGLTF returns a module-cached scene; we clone it so this component owns its
// own rig (rotations, morph influences, shadow flags) and the module stays
// drop-in reusable (no state leaking across mounts / StrictMode / 2nd instance).
// The clone copies morphTargetInfluences per mesh (Mesh.copy) and shares the
// geometry, which is what we want.
//
// Reading from a ref (not a prop) lets the physics loop update the boat 60x a
// second without re-rendering the Canvas.
//
// GLB frame: +X bow, +Y up, +Z starboard. Positive Y rotation moves
// an aft clew to starboard; positive X roll leans the mast to starboard.
// The same physical signs are used by the engine and the rig transfer solver.
// ============================================================================

const SIGN = {
  boom: 1,
  jib: 1,
  rudder: 1,
  heel: 1,
};

const DEG = Math.PI / 180;

/** Model-space sheet route (GLB: +X bow, +Y up, +Z starboard). The jib clew
 * sits above the coachroof (top 2.18 m, x -0.9..3.7, half-width 1.15), so the
 * sheet runs through the lead car on the roof, along its edge outside the
 * sprayhood and round the cockpit winch. `lee` picks the side. */
export const JIB_SHEET_ROUTE = {
  lead: [1.0, 2.24, 1.0],
  roofAft: [-0.85, 2.24, 1.0],
  winch: [-3.4, 1.29, 1.15],
  /** Where the tail of a sheet lies, on the cockpit seat inboard of the winch. */
  tail: [-3.0, 1.08, 0.78],
} as const;
const routePoint = (p: readonly [number, number, number], lee: number, out: THREE.Vector3) => out.set(p[0], p[1], p[2] * lee);
const scratch = { clew: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), points: [] as THREE.Vector3[], wraps: [] as THREE.Vector3[] };
const clampYaw = (yaw: number) => THREE.MathUtils.clamp(yaw, -RIG_PASSPORT.boom.maxYawDegrees, RIG_PASSPORT.boom.maxYawDegrees);

/** Jib sheets: the loaded one round the leeward winch (three turns, as a
 * sheet under load is), the lazy one across the roof to windward with one
 * turn. Light yachts skip the turns and add two mainsheet spans boom to
 * traveler (a full yacht shows the teaching tackle from trim-rig.ts). */
export function writeSheets(rope: RopeLines, clew: THREE.Vector3, lee: number, jibLoad: number, mainsheet: { yaw: number } | null, wraps = !mainsheet) {
  const { a, b, c, points } = scratch;
  rope.begin();
  for (const side of [lee, -lee]) {
    const loaded = side === lee;
    routePoint(JIB_SHEET_ROUTE.lead, side, a);
    const slack = loaded ? ropeSag(clew.distanceTo(a), 1 - jibLoad) : Math.min(0.12, ropeSag(clew.distanceTo(a), 1));
    rope.polyline(sagPoints(clew, a, slack, 5, points));
    routePoint(JIB_SHEET_ROUTE.roofAft, side, b);
    rope.polyline(sagPoints(a, b, loaded ? 0 : 0.03, loaded ? 1 : 3, points));
    if (!wraps) {
      routePoint(JIB_SHEET_ROUTE.winch, side, c);
      rope.polyline(sagPoints(b, c, loaded ? 0.02 : 0.05, 3, points));
      continue;
    }
    const turns = winchWrapPoints(side, b, loaded ? 3 : 1, scratch.wraps);
    rope.polyline(sagPoints(b, turns[0], loaded ? 0.02 : 0.05, 3, points));
    rope.polyline(turns);
    routePoint(JIB_SHEET_ROUTE.tail, side, c);
    rope.polyline(sagPoints(turns[turns.length - 1], c, 0.04, 2, points));
  }
  if (mainsheet) {
    const pose = { yaw: clampYaw(mainsheet.yaw), rise: 0 };
    const top = boomPoint(pose);
    const car = travelerPoint(THREE.MathUtils.clamp(top.starboard * 0.5, -RIG_PASSPORT.traveler.halfTravel, RIG_PASSPORT.traveler.halfTravel));
    for (const offset of [-0.05, 0.05]) {
      a.set(...toGlb({ ...top, forward: top.forward + offset }));
      b.set(...toGlb({ ...car, forward: car.forward + offset }));
      rope.segment(a, b);
    }
  }
  rope.end();
}

/** The mesh under `node` that actually carries morph targets (node may be a
 * group wrapping the mesh, or the mesh itself). */
function findMorphMesh(node: THREE.Object3D | null): THREE.Mesh | null {
  if (!node) return null;
  let found: THREE.Mesh | null = null;
  node.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!found && m.isMesh && m.morphTargetDictionary) found = m;
  });
  return found;
}

/**
 * Upgrade the GLB's flat Sail_Canvas material: slight sheen + softer roughness
 * gives the cloth a lit, premium read (the exported material was roughness=1
 * matte "paper"). Mobile-safe: sheen is a cheap BRDF term, unlike transmission.
 */
function upgradeSailMaterial(mesh: THREE.Mesh | null, weave: THREE.DataTexture) {
  if (!mesh) return;
  const src = mesh.material as THREE.MeshStandardMaterial;
  if (!src || (src as THREE.MeshPhysicalMaterial).sheen === 1) return;
  const mat = new THREE.MeshPhysicalMaterial({
    color: src.color?.clone() ?? new THREE.Color('#f4f2ec'),
    map: src.map ?? null,
    side: THREE.DoubleSide,
    roughness: 0.62,
    metalness: 0,
    sheen: 0.4,
    emissive: new THREE.Color('#d6d8ce'),
    emissiveIntensity: 0.06,
    normalMap: weave,
    normalScale: new THREE.Vector2(0.12, 0.12),
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color('#fff6e6'),
  });
  mat.name = src.name + '_sheen';
  mesh.material = mat;
  return mat;
}

const NO_HIGHLIGHT: readonly HighlightId[] = [];
const ring = { spots: [0, 1, 2].map(() => ({ at: new THREE.Vector3(), radius: 0 })), right: new THREE.Vector3(), up: new THREE.Vector3(), q: new THREE.Quaternion(), cameraQ: new THREE.Quaternion() };

/** Lesson frames point at one detail (?highlight= in the trainer): a ring that
 * faces the camera round it, or the halyard drawn bright. */
function drawHighlight(gear: NonNullable<ReturnType<typeof createDeckGear>>, ids: readonly HighlightId[], lee: number,
  s: YachtState, jibRig: THREE.Object3D, model: THREE.Object3D, camera: THREE.Camera) {
  const key = ids.join(",");
  if (!key && !gear.highlightKey) return;
  gear.highlightKey = key;
  gear.emphasiseHalyard(ids.includes("halyard"));
  const spots: { at: THREE.Vector3; radius: number }[] = [];
  for (const id of ids) {
    const slot = ring.spots[spots.length];
    if (!slot) break;
    if (id === "mainsheet") {
      slot.at.set(...toGlb(travelerPoint(s.mainTrim?.traveler ?? 0))); slot.radius = 0.45; spots.push(slot);
    } else if (id === "telltales") {
      sailPoint("jib", 0.14, 0.5, { camber: s.jibShape?.camber ?? s.camber, twist: 0, luff: 0, reef: 0, furl: s.jibShape?.furl ?? 0, side: lee, time: 0 }, slot.at)
        .applyQuaternion(jibRig.quaternion).add(jibRig.position);
      slot.radius = 0.9; spots.push(slot);
    } else if (id === "vang" || id === "outhaul") {
      // The vang between the mast foot and the boom (RIG_PASSPORT.vangLayout), the outhaul at the boom end.
      const pose = s.mainTrim?.pose ?? { yaw: clampYaw(s.boomAngle), rise: 0 };
      if (id === "vang") {
        const { base, boomRadius, underBoom } = RIG_PASSPORT.vangLayout;
        const top = boomPoint(pose, boomRadius, underBoom);
        slot.at.set(...toGlb({ starboard: (base.starboard + top.starboard) / 2, forward: (base.forward + top.forward) / 2, up: (base.up + top.up) / 2 }));
        slot.radius = 0.55;
      } else {
        slot.at.set(...toGlb(boomPoint(pose, RIG_PASSPORT.boom.length - 0.15, 0)));
        slot.radius = 0.38;
      }
      spots.push(slot);
    } else {
      const spot = gear.spot(id, lee, slot.at);
      if (spot) { slot.radius = spot.radius; spots.push(slot); }
    }
  }
  // The camera's right and up axes, turned into the model's own frame.
  model.getWorldQuaternion(ring.q).invert();
  camera.getWorldQuaternion(ring.cameraQ);
  ring.right.set(1, 0, 0).applyQuaternion(ring.cameraQ).applyQuaternion(ring.q);
  ring.up.set(0, 1, 0).applyQuaternion(ring.cameraQ).applyQuaternion(ring.q);
  gear.ring(spots, ring.right, ring.up);
}

export function Yacht({ stateRef, light = false, detail = true, swell = 1, fenders = false }: {
  stateRef: MutableRefObject<YachtState>;
  light?: boolean;
  /** Telltales, battens, lead cars and the mainsheet tackle of a full yacht. Off on a slow device
   * (the race's "low" profile, the harbour's lite mode): hidden and not updated, no rebuild.
   * The trim study's own tackle (`mainTrim`) still shows. */
  detail?: boolean;
  /** Share of the shared wave height the hull rides (Ocean `swell`). */
  swell?: number;
  /** Keep the fenders over the side (the harbour, the Manoeuvres section). */
  fenders?: boolean;
}) {
  // No Draco or meshopt decoder: drei fetches Draco from www.gstatic.com, which
  // the production CSP blocks. glb-decoders.test.ts keeps every model plain.
  const { scene } = useGLTF(YACHT_MODEL_URL, false, false, observeYachtLoader);
  // Ropes need the material family of this canvas's renderer (rope.ts).
  const nodes = useThree((three) => isNodeRenderer(three.gl));
  const root = useRef<THREE.Group>(null);
  const yawRoot = useRef<THREE.Group>(null);
  const heelLerp = useRef(0);
  const jibAngle = useRef(0);
  const clothTime = useRef(-1);
  const cloth = useRef({ main: { fill: 1, luff: 0, side: 1 }, jib: { fill: 1, luff: 0, side: 1 } });
  const detailRef = useRef(detail);
  useEffect(() => { detailRef.current = detail; }, [detail]);

  // Per-instance clone with shadows enabled (pure: builds and returns a value).
  const model = useMemo(() => {
    const m = scene.clone(true);
    m.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return m;
  }, [scene]);

  // Node lookups live in a ref (not a memo) so the per-frame rig mutations are
  // not treated as modifying a hook-derived value.
  const nodesRef = useRef<{
    mainRig: THREE.Object3D | null;
    jibRig: THREE.Object3D | null;
    rudder: THREE.Object3D | null;
    main: THREE.Mesh | null;
    jib: THREE.Mesh | null;
    sheets: RopeLines | null;
    mainDetails: ReturnType<typeof createSailDetails> | null;
    jibDetails: ReturnType<typeof createSailDetails> | null;
    mainSeams: THREE.LineSegments | null;
    jibSeams: THREE.LineSegments | null;
    trimRig: ReturnType<typeof createTrimRig> | null;
    gear: ReturnType<typeof createDeckGear> | null;
  }>({
    mainRig: null,
    jibRig: null,
    rudder: null,
    main: null,
    jib: null,
    sheets: null,
    mainDetails: null,
    jibDetails: null,
    mainSeams: null,
    jibSeams: null,
    trimRig: null,
    gear: null,
  });

  useEffect(() => {
    // A small woven normal tile; no network texture or extra geometry.
    const data = new Uint8Array(64 * 64 * 4);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const i = (y * 64 + x) * 4;
      data[i] = 128 + Math.round(35 * Math.sin(x * Math.PI / 4));
      data[i + 1] = 128 + Math.round(35 * Math.sin(y * Math.PI / 4));
      data[i + 2] = 250; data[i + 3] = 255;
    }
    const weave = new THREE.DataTexture(data, 64, 64);
    weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
    weave.repeat.set(10, 16);
    weave.magFilter = THREE.LinearFilter;
    weave.minFilter = THREE.LinearMipmapLinearFilter;
    weave.generateMipmaps = true;
    weave.needsUpdate = true;
    const surfaces: { mesh: THREE.Mesh; original: THREE.Material | THREE.Material[]; owned: THREE.Material[] }[] = [];
    model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const original = mesh.material;
      const owned: THREE.Material[] = [];
      const upgrade = (material: THREE.Material) => {
        if (!material.name.startsWith("Gelcoat_White")) return material;
        const source = material as THREE.MeshStandardMaterial;
        const finish = new THREE.MeshPhysicalMaterial({ color: source.color, map: source.map,
          roughness: 0.26, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.2 });
        finish.name = source.name;
        owned.push(finish);
        return finish;
      };
      mesh.material = Array.isArray(original) ? original.map(upgrade) : upgrade(original);
      if (owned.length) surfaces.push({ mesh, original, owned });
    });
    const main = findMorphMesh(model.getObjectByName('MainSail') ?? null);
    const jib = findMorphMesh(model.getObjectByName('Jib') ?? null);
    const oldMainGeometry = main?.geometry;
    const oldJibGeometry = jib?.geometry;
    const mainGeometry = createSailGeometry(light ? 14 : 24, light ? 22 : 36);
    const jibGeometry = createSailGeometry(light ? 14 : 24, light ? 22 : 36);
    const sheets = createRopeLines("Rig_Sheets", 80, ROPE_COLOR.sheet, light ? 1.6 : 2.2, nodes);
    model.add(sheets.object);
    // Telltales and battens ride the cloth; skipped on light (rival) yachts.
    const mainDetails = light ? null : createSailDetails("main");
    const jibDetails = light ? null : createSailDetails("jib");
    const trimRig = createTrimRig(model, nodes);
    // Lead cars, the halyard and its clutch, and the lesson highlight ring; not on light (rival) yachts.
    const gear = light ? null : createDeckGear(nodes);
    if (gear) model.add(gear.group);
    const mainSeams = createSailSeams();
    const jibSeams = createSailSeams();
    const initial: SailShape = { camber: 0.5, twist: 0.35, luff: 0, reef: 0, side: -1, time: 0 };
    updateSailGeometry(mainGeometry, "main", initial);
    updateSailGeometry(jibGeometry, "jib", initial);
    if (main) { main.geometry = mainGeometry; main.add(mainSeams); if (mainDetails) main.add(mainDetails.mesh); }
    if (jib) { jib.geometry = jibGeometry; jib.add(jibSeams); if (jibDetails) jib.add(jibDetails.mesh); }
    // The exported sheets are rigid and do not follow the boom or the clew;
    // writeSheets() draws them live. Fenders only hang in the harbour.
    const decorations = ["Anatomy_Sheets",
      ...(fenders ? [] : ["Anatomy_Fender_-1", "Anatomy_Fender_1", "Anatomy_Fender_Line_-1", "Anatomy_Fender_Line_1"])].map((name) => model.getObjectByName(name));
    decorations.forEach((object) => { if (object) object.visible = false; });
    const mainMaterial = main?.material;
    const jibMaterial = jib?.material;
    const mainUpgrade = upgradeSailMaterial(main, weave);
    const jibUpgrade = upgradeSailMaterial(jib, weave);
    nodesRef.current = {
      mainRig: model.getObjectByName('MainRig') ?? null,
      jibRig: model.getObjectByName('JibRig') ?? null,
      rudder: model.getObjectByName('Rudder') ?? null,
      main,
      jib,
      mainSeams,
      jibSeams,
      sheets,
      mainDetails,
      jibDetails,
      trimRig,
      gear,
    };
    return () => {
      trimRig.dispose();
      gear?.dispose();
      if (main && oldMainGeometry) { main.geometry = oldMainGeometry; main.remove(mainSeams); }
      if (jib && oldJibGeometry) { jib.geometry = oldJibGeometry; jib.remove(jibSeams); }
      for (const details of [mainDetails, jibDetails]) if (details) { details.mesh.removeFromParent(); details.dispose(); }
      model.remove(sheets.object); sheets.dispose();
      mainGeometry.dispose(); jibGeometry.dispose();
      for (const seam of [mainSeams, jibSeams]) { seam.geometry.dispose(); (seam.material as THREE.Material).dispose(); }
      decorations.forEach((object) => { if (object) object.visible = true; });
      if (main && mainMaterial) main.material = mainMaterial;
      if (jib && jibMaterial) jib.material = jibMaterial;
      for (const surface of surfaces) { surface.mesh.material = surface.original; surface.owned.forEach((material) => material.dispose()); }
      weave.dispose();
      mainUpgrade?.dispose();
      jibUpgrade?.dispose();
    };
  }, [model, light, fenders, nodes]);

  useFrame((st, dt) => {
    // A hidden yacht (a far rival drawn as the far boat, M2-6) skips its rig and cloth work.
    for (let o: THREE.Object3D | null = yawRoot.current; o; o = o.parent) if (!o.visible) return;
    const n = nodesRef.current;
    const s = stateRef.current;
    // A full yacht always shows its mainsheet tackle; the trim study drives it, otherwise the boom does.
    const boomYaw = n.mainRig ? n.mainRig.rotation.y / DEG / SIGN.boom : s.boomAngle;
    const rich = !light && detailRef.current;
    n.trimRig?.update(s.mainTrim ?? (!rich || s.mainHoisted === false ? undefined
      : { pose: { yaw: clampYaw(boomYaw), rise: 0 }, traveler: 0, slack: 0.3 }));
    if (n.main) n.main.visible = s.mainHoisted !== false;
    if (n.mainSeams) n.mainSeams.visible = s.mainHoisted !== false;
    const k = Math.min(1, dt * 8);
    const t = st.clock.elapsedTime;
    const rigK = s.rigResolved ? 1 : k;
    if (n.mainRig) n.mainRig.rotation.y = THREE.MathUtils.lerp(n.mainRig.rotation.y, SIGN.boom * s.boomAngle * DEG, rigK);
    jibAngle.current = THREE.MathUtils.lerp(jibAngle.current, SIGN.jib * s.jibAngle * DEG, rigK);
    if (n.jibRig) n.jibRig.quaternion.setFromAxisAngle(FORESTAY_AXIS, jibAngle.current);
    if (n.rudder) n.rudder.rotation.y = THREE.MathUtils.lerp(n.rudder.rotation.y, SIGN.rudder * s.rudderAngle * DEG, k);
    const response = 1 - Math.exp(-Math.min(dt, 0.1) / 0.24);
    for (const kind of ["main", "jib"] as const) {
      const target = kind === "jib" ? s.jibShape ?? s : s;
      const shape = cloth.current[kind];
      const angle = kind === "main" ? s.boomAngle : s.jibAngle;
      const side = Math.abs(angle) < .5 ? s.sailSide ?? 1 : Math.sign(angle);
      shape.fill += ((target.fill ?? 1) - shape.fill) * response;
      shape.luff += (target.luff - shape.luff) * response;
      shape.side += (side - shape.side) * response;
    }
    if (t - clothTime.current > 1 / (light ? 20 : 30) || t < clothTime.current) {
      clothTime.current = t;
      for (const [mesh, seam, kind, shape] of [
        [n.main, n.mainSeams, "main", { camber: s.camber, twist: s.twist, boomRise: s.mainTrim?.pose.rise, outhaulEase: s.mainTrim?.outhaulEase, luff: cloth.current.main.luff, fill: cloth.current.main.fill, airSpeed: s.airSpeed, reef: s.reef, side: cloth.current.main.side, time: t }],
        [n.jib, n.jibSeams, "jib", { camber: s.jibShape?.camber ?? s.camber, twist: s.jibShape?.twist ?? s.twist,
          luff: cloth.current.jib.luff, fill: cloth.current.jib.fill, airSpeed: s.jibShape?.airSpeed ?? s.airSpeed, reef: 0, furl: s.jibShape?.furl ?? 0, side: cloth.current.jib.side, time: t }],
      ] as const) {
        if (mesh) updateSailGeometry(mesh.geometry, kind, shape);
        if (seam) updateSailSeams(seam, kind, shape);
      }
      if (rich) n.mainDetails?.update({ camber: s.camber, twist: s.twist, boomRise: s.mainTrim?.pose.rise, outhaulEase: s.mainTrim?.outhaulEase,
        luff: cloth.current.main.luff, fill: cloth.current.main.fill, airSpeed: s.airSpeed, reef: s.reef, side: cloth.current.main.side, time: t }, s.stall ?? 0);
      if (rich) n.jibDetails?.update({ camber: s.jibShape?.camber ?? s.camber, twist: s.jibShape?.twist ?? s.twist, luff: cloth.current.jib.luff,
        fill: cloth.current.jib.fill, airSpeed: s.jibShape?.airSpeed ?? s.airSpeed, reef: 0, furl: s.jibShape?.furl ?? 0, side: cloth.current.jib.side, time: t }, s.jibShape?.stall ?? 0);
      if (n.mainDetails) n.mainDetails.mesh.visible = rich && s.mainHoisted !== false;
      if (n.jibDetails) n.jibDetails.mesh.visible = rich && (s.jibShape?.furl ?? 0) < 0.85;
    }
    if (n.sheets && n.jibRig) {
      const clew = sailPoint("jib", 1, 0, { camber: 0, twist: 0, luff: 0, reef: 0, furl: s.jibShape?.furl ?? 0, side: 1, time: 0 }, scratch.clew)
        .applyQuaternion(n.jibRig.quaternion).add(n.jibRig.position);
      const lee = Math.sign(jibAngle.current) || s.sailSide || 1;
      const jibLoad = THREE.MathUtils.clamp(s.jibShape?.fill ?? s.fill ?? 1, 0, 1);
      writeSheets(n.sheets, clew, lee, jibLoad, light && !s.mainTrim && s.mainHoisted !== false ? { yaw: boomYaw } : null, !light);
      if (n.gear) {
        n.gear.group.visible = rich;
        if (rich) drawHighlight(n.gear, s.highlight ?? NO_HIGHLIGHT, lee, s, n.jibRig, model, st.camera);
      }
    }
    const yaw = s.heading === undefined ? 0 : (90 - s.heading) * DEG;
    if (yawRoot.current) yawRoot.current.rotation.y = yaw;
    if (root.current) {
      // Heel from the trim state, smoothed.
      heelLerp.current = THREE.MathUtils.lerp(heelLerp.current, SIGN.heel * s.heel * DEG, k);
      // Ride the swell: sample the shared wave field at four hull points for
      // heave (center), pitch (bow vs stern, X axis) and roll (port vs stbd, Z).
      const waveAt = (x: number, z: number) => sampleWave(
        x * Math.cos(yaw) + z * Math.sin(yaw) + (s.travel?.x ?? 0),
        -x * Math.sin(yaw) + z * Math.cos(yaw) + (s.travel?.z ?? 0), t, swell,
      ).y;
      const center = waveAt(0, 0);
      const bow = waveAt(5.8, 0);
      const stern = waveAt(-5.8, 0);
      const port = waveAt(0, -1.6);
      const stbd = waveAt(0, 1.6);
      root.current.position.y = center;
      root.current.rotation.x = heelLerp.current + Math.atan2(stbd - port, 3.2) * 0.5;
      root.current.rotation.z = Math.atan2(bow - stern, 11.6) * 0.6;
    }
  });

  return (
    <group ref={yawRoot}><group ref={root}>
      <primitive object={model} />
    </group></group>
  );
}
