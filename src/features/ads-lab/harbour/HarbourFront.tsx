'use client';

import { createContext, memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Language } from "../../../lib/product/catalog";
import { YACHT_MODEL_URL } from "../../simulator-3d/config";
import type { BoardCreative } from "../FloatingBoard";
import { CREATIVE_SIZES, SPONSOR, paintCreative, paintFacade, type CreativeId } from "./creatives";
import { SSP_SURFACE, type HarbourSurfaceId } from "./harbour-plan";

// ============================================================================
// HarbourFront - a waterfront for in-game ads (owner idea 2026-12-01): a high
// road bridge over the harbour entrance with a banner, and behind it a quay
// with moored yachts, a café, shops, a rooftop billboard, cars and a bus.
// Every ad surface is one AdSurface (a plane with a creative) that registers
// with the harbour meter (HarbourMeter.tsx) and is measured on its own, like
// the floating board (board-viewability.ts). Only in Settings > Ads.
//
// Scene frame of the ads lab: the yacht sails east (+x), so the harbour lies
// ahead on +x and faces the boat (-x); +z is starboard. Metres, water at y 0.
// ============================================================================

const DEG = Math.PI / 180;

export const BRIDGE = { x: 110, clearance: 30, deck: 2.4, width: 12, half: 600, piers: [55, 140, 225] } as const;
export const QUAY = { x: 230, top: 1.4, depth: 70, half: 210 } as const;
const PROMENADE = { from: 230, to: 246 } as const;
const ROAD = { from: 246, to: 257 } as const;
const BUILDINGS_X = 262;
const FLOOR = 3.4;

const CONCRETE = "#cfc9bc";
const STONE = "#e6dccb";

function useMaterials() {
  const m = useMemo(() => ({
    concrete: new THREE.MeshStandardMaterial({ color: CONCRETE, roughness: 0.92 }),
    darkConcrete: new THREE.MeshStandardMaterial({ color: "#9e988c", roughness: 0.95 }),
    paving: new THREE.MeshStandardMaterial({ color: STONE, roughness: 0.9 }),
    asphalt: new THREE.MeshStandardMaterial({ color: "#4a4d52", roughness: 0.95 }),
    rail: new THREE.MeshStandardMaterial({ color: "#eef2f4", roughness: 0.5, metalness: 0.3 }),
    steel: new THREE.MeshStandardMaterial({ color: "#5d6a73", roughness: 0.6, metalness: 0.4 }),
    trunk: new THREE.MeshStandardMaterial({ color: "#8a6a4a", roughness: 0.9 }),
    leaves: new THREE.MeshStandardMaterial({ color: "#4f8a3c", roughness: 0.85, flatShading: true }),
    rock: new THREE.MeshStandardMaterial({ color: "#a39b8c", roughness: 1, flatShading: true }),
    glass: new THREE.MeshStandardMaterial({ color: "#2c4656", roughness: 0.2, metalness: 0.5 }),
    tyre: new THREE.MeshStandardMaterial({ color: "#1d1f22", roughness: 0.9 }),
    white: new THREE.MeshStandardMaterial({ color: "#f4f4f0", roughness: 0.6 }),
    red: new THREE.MeshStandardMaterial({ color: "#c8423b", roughness: 0.6 }),
    roof: new THREE.MeshStandardMaterial({ color: "#c46a45", roughness: 0.9, flatShading: true }),
  }), []);
  useEffect(() => () => Object.values(m).forEach((x) => x.dispose()), [m]);
  return m;
}

/** What a surface tells the meter: its plane, size and the creative it shows now. */
export interface SurfaceEntry {
  readonly mesh: THREE.Mesh;
  readonly width: number;
  readonly height: number;
  /** "demo" for our painted creative, otherwise the SSP ad id: a new creative starts a new count. */
  readonly creative: string;
  readonly ssp: boolean;
}
export interface HarbourHub {
  readonly lang: Language;
  /** The SSP's image for the billboard, when the app got one. */
  readonly billboard: BoardCreative | null;
  register(id: HarbourSurfaceId, entry: SurfaceEntry): () => void;
  /** The SSP image is on the billboard: the app may fire Hybrid's load tracker. */
  onImageReady(adId: string): void;
}
export const HarbourHubContext = createContext<HarbourHub | null>(null);

function creativeTexture(id: CreativeId, lang: Language): THREE.Texture | null {
  const canvas = paintCreative(id, lang);
  if (!canvas) return null;
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Loads the SSP image for the billboard; null until it is decoded. */
function useSspTexture(creative: BoardCreative | null): { id: string; map: THREE.Texture } | null {
  const [texture, setTexture] = useState<{ id: string; map: THREE.Texture } | null>(null);
  useEffect(() => {
    if (!creative) return;
    let live = true;
    const image = new Image();
    image.onload = () => {
      if (!live) return;
      const map = new THREE.Texture(image);
      map.colorSpace = THREE.SRGBColorSpace;
      map.needsUpdate = true;
      setTexture({ id: creative.id, map });
    };
    image.onerror = () => { if (live) setTexture(null); };
    image.src = creative.src;
    return () => { live = false; image.onload = null; image.onerror = null; };
  }, [creative]);
  useEffect(() => () => texture?.map.dispose(), [texture]);
  return creative && texture?.id === creative.id ? texture : null;
}

/**
 * One ad surface: a creative on a plane facing `yaw` (0 = towards -x, the arriving boat).
 * Height follows the creative's ratio. With `surface` it is measured by the harbour meter;
 * the billboard swaps our demo creative for the SSP's image once that image is decoded.
 */
export function AdSurface({ id, surface, width, position, yaw = 0, glow = 0.35 }: {
  id: CreativeId; surface?: HarbourSurfaceId; width: number; position: readonly [number, number, number]; yaw?: number; glow?: number;
}) {
  const hub = useContext(HarbourHubContext);
  const lang = hub?.lang ?? "ru";
  const mesh = useRef<THREE.Mesh>(null);
  const ssp = useSspTexture(surface === SSP_SURFACE ? hub?.billboard ?? null : null);
  const demo = useMemo(() => creativeTexture(id, lang), [id, lang]);
  useEffect(() => () => demo?.dispose(), [demo]);
  const map = ssp?.map ?? demo;
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ map, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: glow, roughness: 0.55, side: THREE.DoubleSide }),
    [map, glow],
  );
  useEffect(() => () => material.dispose(), [material]);
  const { width: w, height: h } = CREATIVE_SIZES[id];
  const height = (width * h) / w;
  const creative = ssp?.id ?? "demo";
  useLayoutEffect(() => {
    if (!hub || !surface || !mesh.current) return;
    return hub.register(surface, { mesh: mesh.current, width, height, creative, ssp: Boolean(ssp) });
  }, [hub, surface, width, height, creative, ssp]);
  useEffect(() => { if (ssp) hub?.onImageReady(ssp.id); }, [hub, ssp]);
  return (
    <mesh ref={mesh} position={position as [number, number, number]} rotation={[0, -Math.PI / 2 + yaw, 0]} material={material} userData={{ adSurface: surface ?? id }}>
      <planeGeometry args={[width, height]} />
    </mesh>
  );
}

/** The high road bridge over the entrance: piers, deck, rails, lamps, a banner on the seaward side, traffic. */
function Bridge({ m, sponsored }: { m: ReturnType<typeof useMaterials>; sponsored: boolean }) {
  const { x, clearance, deck, width, half, piers } = BRIDGE;
  const top = clearance + deck;
  const pierZ = piers.flatMap((z) => [z, -z]);
  return (
    <group>
      <mesh position={[x, clearance + deck / 2, 0]} material={m.concrete} castShadow receiveShadow>
        <boxGeometry args={[width, deck, half * 2]} />
      </mesh>
      {/* Girders under the deck give it depth from below. */}
      {[-3.5, 3.5].map((dx) => (
        <mesh key={dx} position={[x + dx, clearance - 0.6, 0]} material={m.darkConcrete}>
          <boxGeometry args={[1.2, 1.2, half * 2]} />
        </mesh>
      ))}
      {pierZ.map((z) => (
        <group key={z} position={[x, 0, z]}>
          {[-3.6, 3.6].map((dx) => (
            <mesh key={dx} position={[dx, clearance / 2 - 1, 0]} material={m.concrete} castShadow>
              <cylinderGeometry args={[1.5, 1.9, clearance + 2, 16]} />
            </mesh>
          ))}
          <mesh position={[0, clearance - 1.6, 0]} material={m.concrete}>
            <boxGeometry args={[10, 2, 3.2]} />
          </mesh>
          <mesh position={[0, 0.2, 0]} material={m.darkConcrete}>
            <cylinderGeometry args={[6.2, 6.8, 1.2, 20]} />
          </mesh>
        </group>
      ))}
      {[x - width / 2 + 0.2, x + width / 2 - 0.2].map((rx) => (
        <group key={rx}>
          <mesh position={[rx, top + 1.1, 0]} material={m.rail}>
            <boxGeometry args={[0.12, 0.12, half * 2]} />
          </mesh>
          <mesh position={[rx, top + 0.55, 0]} material={m.rail}>
            <boxGeometry args={[0.08, 0.08, half * 2]} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: 21 }, (_, i) => -200 + i * 20).map((z) => (
        <group key={z} position={[x - width / 2 + 0.6, top, z]}>
          <mesh position={[0, 3.5, 0]} material={m.steel}>
            <cylinderGeometry args={[0.09, 0.12, 7, 6]} />
          </mesh>
          <mesh position={[0.6, 7, 0]} material={m.white}>
            <boxGeometry args={[1.4, 0.18, 0.4]} />
          </mesh>
        </group>
      ))}
      {/* The banner hangs from the seaward edge of the deck, over the channel. */}
      <AdSurface id={sponsored ? "cup" : "bridge"} surface="bridge" width={40} position={[x - width / 2 - 0.08, top - 2.5, 0]} glow={0.45} />
      <Car m={m} color="#d64545" position={[x - 2.6, top, -60]} heading={1} />
      <Car m={m} color="#f2f2f2" position={[x - 2.6, top, 18]} heading={1} />
      <Car m={m} color="#2f5d8a" position={[x + 2.6, top, -12]} heading={-1} />
      <Car m={m} color="#f1c232" position={[x + 2.6, top, 74]} heading={-1} />
      <Bus m={m} surface="bus-bridge" position={[x - 2.6, top, -26]} heading={1} />
    </group>
  );
}

function Car({ m, color, position, heading }: { m: ReturnType<typeof useMaterials>; color: string; position: readonly [number, number, number]; heading: 1 | -1 }) {
  const paint = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.4 }), [color]);
  useEffect(() => () => paint.dispose(), [paint]);
  return (
    <group position={position as [number, number, number]} rotation={[0, heading > 0 ? 0 : Math.PI, 0]}>
      <mesh position={[0, 0.62, 0]} material={paint} castShadow>
        <boxGeometry args={[1.8, 0.7, 4.3]} />
      </mesh>
      <mesh position={[0, 1.2, -0.2]} material={m.glass}>
        <boxGeometry args={[1.6, 0.55, 2.2]} />
      </mesh>
      {[[-0.85, 1.35], [0.85, 1.35], [-0.85, -1.35], [0.85, -1.35]].map(([wx, wz]) => (
        <mesh key={`${wx}${wz}`} position={[wx, 0.34, wz]} rotation={[0, 0, Math.PI / 2]} material={m.tyre}>
          <cylinderGeometry args={[0.34, 0.34, 0.24, 12]} />
        </mesh>
      ))}
    </group>
  );
}

/** A city bus with our course on its seaward side. */
function Bus({ m, surface, position, heading }: { m: ReturnType<typeof useMaterials>; surface: HarbourSurfaceId; position: readonly [number, number, number]; heading: 1 | -1 }) {
  return (
    <group position={position as [number, number, number]} rotation={[0, heading > 0 ? 0 : Math.PI, 0]}>
      <mesh position={[0, 1.75, 0]} material={m.white} castShadow>
        <boxGeometry args={[2.5, 2.9, 12]} />
      </mesh>
      <mesh position={[0, 2.5, 0]} material={m.glass}>
        <boxGeometry args={[2.56, 0.9, 11.4]} />
      </mesh>
      <AdSurface id="bus" surface={surface} width={9} position={[-1.29, 1.6, 0.4]} glow={0.3} />
      {[-4, 4].flatMap((wz) => [-1.1, 1.1].map((wx) => (
        <mesh key={`${wx}${wz}`} position={[wx, 0.5, wz]} rotation={[0, 0, Math.PI / 2]} material={m.tyre}>
          <cylinderGeometry args={[0.5, 0.5, 0.3, 12]} />
        </mesh>
      )))}
    </group>
  );
}

function Palm({ m, position }: { m: ReturnType<typeof useMaterials>; position: readonly [number, number, number] }) {
  return (
    <group position={position as [number, number, number]}>
      <mesh position={[0, 3.6, 0]} rotation={[0, 0, 0.05]} material={m.trunk}>
        <cylinderGeometry args={[0.18, 0.3, 7.2, 7]} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[0, 7.1, 0]} rotation={[0.9, (i * 360 / 7) * DEG, 0]} material={m.leaves}>
          <coneGeometry args={[0.55, 4.2, 4, 1, false]} />
        </mesh>
      ))}
    </group>
  );
}

function Lamp({ m, position }: { m: ReturnType<typeof useMaterials>; position: readonly [number, number, number] }) {
  return (
    <group position={position as [number, number, number]}>
      <mesh position={[0, 2.2, 0]} material={m.steel}>
        <cylinderGeometry args={[0.07, 0.1, 4.4, 6]} />
      </mesh>
      <mesh position={[0, 4.5, 0]} material={m.white}>
        <sphereGeometry args={[0.28, 10, 8]} />
      </mesh>
    </group>
  );
}

const WALLS = ["#f3efe4", "#e8c07d", "#d98b62", "#a9cfd8", "#f4e1c1", "#e9b7a6", "#f3efe4", "#cfe0c3"];

interface House { z: number; width: number; floors: number; wall: string; roof: "flat" | "tiles" }

/** The town row behind the road: widths, floors and colours from a fixed seed. */
function houses(): House[] {
  const out: House[] = [];
  let z = -QUAY.half + 8;
  let i = 0;
  while (z < QUAY.half - 20) {
    const width = 12 + ((i * 7) % 4) * 4;
    const floors = 2 + ((i * 5 + 1) % 4);
    out.push({ z: z + width / 2, width, floors, wall: WALLS[i % WALLS.length]!, roof: i % 3 === 1 ? "flat" : "tiles" });
    z += width + 1;
    i += 1;
  }
  return out;
}

function Building({ house, m }: { house: House; m: ReturnType<typeof useMaterials> }) {
  const depth = 16;
  const height = house.floors * FLOOR + 1.2;
  const materials = useMemo(() => {
    const wall = new THREE.MeshStandardMaterial({ color: house.wall, roughness: 0.9 });
    const canvas = paintFacade(house.wall, house.floors, Math.max(2, Math.round(house.width / 4)));
    const map = canvas ? new THREE.CanvasTexture(canvas) : null;
    if (map) map.colorSpace = THREE.SRGBColorSpace;
    const front = new THREE.MeshStandardMaterial({ map, roughness: 0.85 });
    const top = new THREE.MeshStandardMaterial({ color: "#e9e4d8", roughness: 0.95 });
    return { list: [wall, front, top, wall, wall, wall], dispose: () => { [wall, front, top].forEach((x) => x.dispose()); map?.dispose(); } };
  }, [house]);
  useEffect(() => materials.dispose, [materials]);
  return (
    <group position={[BUILDINGS_X + depth / 2, 0, house.z]}>
      <mesh position={[0, QUAY.top + height / 2, 0]} material={materials.list} castShadow receiveShadow>
        <boxGeometry args={[depth, height, house.width]} />
      </mesh>
      {house.roof === "tiles" ? (
        <mesh position={[0, QUAY.top + height + 1.6, 0]} rotation={[0, 0, 0]} material={m.roof} castShadow>
          <cylinderGeometry args={[0.01, depth * 0.62, 3.2, 4, 1]} />
        </mesh>
      ) : null}
    </group>
  );
}

const BOAT_HIDDEN = new Set(["MainSail", "Jib", "Helmsman", "Crew_Starboard", "Crew_Port", "Anatomy_Sheets", "Battens", "SailNumber",
  "Main_Telltales", "Jib_Telltales", "Running_Rigging", "Teaching_MainTackle", "Sprayhood"]);

/** Yachts moored stern-to along the quay, sails stowed. */
function MooredYachts({ slots }: { slots: readonly number[] }) {
  const { scene } = useGLTF(YACHT_MODEL_URL, false, false);
  const boats = useMemo(() => slots.map(() => {
    const clone = scene.clone(true);
    clone.traverse((o) => { if (BOAT_HIDDEN.has(o.name)) o.visible = false; });
    return clone;
  }), [scene, slots]);
  return (
    <>
      {boats.map((boat, i) => (
        <primitive key={i} object={boat} position={[QUAY.x - 7.2, 0, slots[i]]} rotation={[0, Math.PI, 0]} />
      ))}
    </>
  );
}

/** Café terrace on the promenade: a striped awning on posts, its valance is the ad; umbrellas and tables in front. */
function Cafe({ m, z }: { m: ReturnType<typeof useMaterials>; z: number }) {
  const looks = useMemo(() => {
    const umbrella = new THREE.MeshStandardMaterial({ color: "#1d7a5f", roughness: 0.8, side: THREE.DoubleSide });
    const canvas = document.createElement("canvas");
    canvas.width = 64; canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? "#ffffff" : "#1d7a5f"; ctx.fillRect(i * 16, 0, 16, 64); }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.repeat.set(6, 1);
    const awning = new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide });
    return { umbrella, awning, dispose: () => { umbrella.dispose(); awning.dispose(); map.dispose(); } };
  }, []);
  useEffect(() => looks.dispose, [looks]);
  const front = PROMENADE.to - 9;
  return (
    <group>
      {/* Awning: from the house side down towards the water. */}
      <mesh position={[(front + PROMENADE.to) / 2, QUAY.top + 3.4, z]} rotation={[0, 0, -0.12]} material={looks.awning} castShadow>
        <boxGeometry args={[PROMENADE.to - front, 0.08, 16]} />
      </mesh>
      {[-7.6, 7.6].flatMap((dz) => [front + 0.4, PROMENADE.to - 0.4].map((px) => (
        <mesh key={`${dz}${px}`} position={[px, QUAY.top + 1.6, z + dz]} material={m.steel}>
          <cylinderGeometry args={[0.07, 0.07, 3.2, 6]} />
        </mesh>
      )))}
      <AdSurface id="cafe" surface="cafe" width={16} position={[front - 0.05, QUAY.top + 2.55, z]} glow={0.3} />
      {[-5, 0, 5].flatMap((dz) => [0, 1].map((row) => (
        <group key={`t${dz}${row}`} position={[front + 2.5 + row * 3, QUAY.top, z + dz + row * 1.5]}>
          <mesh position={[0, 0.72, 0]} material={m.white}>
            <cylinderGeometry args={[0.45, 0.45, 0.06, 12]} />
          </mesh>
          <mesh position={[0, 0.36, 0]} material={m.steel}>
            <cylinderGeometry args={[0.04, 0.04, 0.72, 6]} />
          </mesh>
        </group>
      )))}
      {[-5, 0, 5].map((dz) => (
        <group key={`u${dz}`} position={[front - 3.2, QUAY.top, z + dz]}>
          <mesh position={[0, 1.2, 0]} material={m.steel}>
            <cylinderGeometry args={[0.04, 0.04, 2.4, 6]} />
          </mesh>
          <mesh position={[0, 2.45, 0]} material={looks.umbrella} castShadow>
            <coneGeometry args={[1.6, 0.6, 8, 1, true]} />
          </mesh>
          <mesh position={[0, 0.72, 0]} material={m.white}>
            <cylinderGeometry args={[0.45, 0.45, 0.06, 12]} />
          </mesh>
        </group>
      ))}
      {[-9.5, 9.5].map((dz) => (
        <group key={dz} position={[PROMENADE.from + 2.2, QUAY.top, z + dz]}>
          <mesh position={[0, 3.2, 0]} material={m.steel}>
            <cylinderGeometry args={[0.05, 0.05, 6.4, 6]} />
          </mesh>
          <AdSurface id="flag" surface={dz < 0 ? "flag-north" : "flag-south"} width={1.3} position={[0, 3.6, 0.7]} yaw={0} glow={0.25} />
        </group>
      ))}
    </group>
  );
}

const CLOTHES = ["#e74c3c", "#2e86de", "#f5f6fa", "#f1c40f", "#27ae60", "#8e44ad", "#34495e", "#e67e22"];

/** People on the promenade: simple figures, enough to make the quay feel alive. */
function People({ m }: { m: ReturnType<typeof useMaterials> }) {
  const crowd = useMemo(() => Array.from({ length: 46 }, (_, i) => ({
    x: PROMENADE.from + 2 + ((i * 53) % 130) / 10,
    z: -170 + ((i * 97) % 340),
    color: CLOTHES[i % CLOTHES.length]!,
    h: 1.62 + ((i * 7) % 5) * 0.06,
  })), []);
  const clothes = useMemo(() => CLOTHES.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 })), []);
  const skin = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d9a884", roughness: 0.8 }), []);
  useEffect(() => () => { clothes.forEach((c) => c.dispose()); skin.dispose(); }, [clothes, skin]);
  return (
    <>
      {crowd.map((p, i) => (
        <group key={i} position={[p.x, QUAY.top, p.z]}>
          <mesh position={[0, p.h * 0.42, 0]} material={m.asphalt}>
            <cylinderGeometry args={[0.13, 0.16, p.h * 0.5, 6]} />
          </mesh>
          <mesh position={[0, p.h * 0.72, 0]} material={clothes[i % clothes.length]}>
            <capsuleGeometry args={[0.2, p.h * 0.22, 3, 8]} />
          </mesh>
          <mesh position={[0, p.h * 0.94, 0]} material={skin}>
            <sphereGeometry args={[0.12, 8, 6]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Breakwater with rocks and a lighthouse, closing the harbour on the starboard side. */
function Breakwater({ m }: { m: ReturnType<typeof useMaterials> }) {
  const from = 168;
  const z = 96;
  const rocks = useMemo(() => Array.from({ length: 34 }, (_, i) => ({
    x: from + 2 + (i * 1.9) % (QUAY.x - from), z: z + ((i * 37) % 9) - 4.5, s: 1.2 + ((i * 13) % 5) * 0.35, r: i * 0.7,
  })), []);
  return (
    <group>
      <mesh position={[(from + QUAY.x) / 2, 1.1, z]} material={m.concrete} castShadow receiveShadow>
        <boxGeometry args={[QUAY.x - from, 3.4, 6]} />
      </mesh>
      {rocks.map((r, i) => (
        <mesh key={i} position={[r.x, 0.2, r.z]} rotation={[r.r, r.r * 1.3, 0]} material={m.rock}>
          <dodecahedronGeometry args={[r.s, 0]} />
        </mesh>
      ))}
      <group position={[from + 3, 2.8, z]}>
        <mesh position={[0, 5, 0]} material={m.white} castShadow>
          <cylinderGeometry args={[1.1, 1.5, 10, 16]} />
        </mesh>
        <mesh position={[0, 10.6, 0]} material={m.red}>
          <cylinderGeometry args={[1.3, 1.3, 1.2, 16]} />
        </mesh>
        <mesh position={[0, 11.9, 0]} material={m.red}>
          <coneGeometry args={[1.2, 1.4, 16]} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * The whole waterfront, at its own origin: the harbour camera moves the parent group
 * along the course. `sponsored` dresses the bridge in the sponsor's banner. The ad
 * surfaces are listed in harbour-plan.ts.
 */
export const HarbourFront = memo(function HarbourFront({ sponsored = false }: { sponsored?: boolean }) {
  const m = useMaterials();
  const row = useMemo(() => houses(), []);
  const billboardHouse = row.reduce((best, h) => (Math.abs(h.z + 25) < Math.abs(best.z + 25) ? h : best), row[0]!);
  const billboardTop = QUAY.top + billboardHouse.floors * FLOOR + 1.2;
  const slots = useMemo(() => [...Array.from({ length: 7 }, (_, i) => -46 + i * 5.6), ...Array.from({ length: 6 }, (_, i) => 40 + i * 5.6)], []);
  // No palm in front of the café or the shop sign: a tree must not be what hides an ad.
  const palms = useMemo(() => Array.from({ length: 22 }, (_, i) => -190 + i * 18).filter((z) => Math.abs(z - 10) > 12 && Math.abs(z + 20) > 10), []);
  return (
    <group>
      <Bridge m={m} sponsored={sponsored} />
      {/* Quay: sea wall, promenade, road and the pavement in front of the houses. */}
      <mesh position={[QUAY.x + QUAY.depth / 2, (QUAY.top - 3) / 2, 0]} material={m.concrete} receiveShadow>
        <boxGeometry args={[QUAY.depth, QUAY.top + 3, QUAY.half * 2]} />
      </mesh>
      <mesh position={[(PROMENADE.from + PROMENADE.to) / 2, QUAY.top + 0.02, 0]} material={m.paving} receiveShadow>
        <boxGeometry args={[PROMENADE.to - PROMENADE.from, 0.06, QUAY.half * 2]} />
      </mesh>
      <mesh position={[(ROAD.from + ROAD.to) / 2, QUAY.top + 0.03, 0]} material={m.asphalt} receiveShadow>
        <boxGeometry args={[ROAD.to - ROAD.from, 0.06, QUAY.half * 2]} />
      </mesh>
      {row.map((house) => <Building key={house.z} house={house} m={m} />)}
      {/* Rooftop billboard facing the harbour entrance. */}
      <group position={[BUILDINGS_X + 4, billboardTop, billboardHouse.z]}>
        {[-6, 6].map((dz) => (
          <mesh key={dz} position={[0.3, 2, dz]} material={m.steel}>
            <boxGeometry args={[0.3, 4, 0.3]} />
          </mesh>
        ))}
        <mesh position={[0.25, 4 + 5.06, 0]} material={m.steel}>
          <boxGeometry args={[0.3, 10.4, 18.4]} />
        </mesh>
        <AdSurface id="billboard" surface="billboard" width={18} position={[0, 4 + 5.06, 0]} glow={0.4} />
      </group>
      {/* Shop signs over the ground floors. */}
      <AdSurface id="shop" surface="shop" width={14} position={[BUILDINGS_X - 0.06, QUAY.top + 4.6, billboardHouse.z + 5]} />
      <AdSurface id="gelato" surface="gelato" width={10} position={[BUILDINGS_X - 0.06, QUAY.top + 4.6, row[10]!.z]} />
      {/* A poster kiosk on the promenade. */}
      <group position={[PROMENADE.from + 6, QUAY.top, -3]}>
        <mesh position={[0.5, 2, 0]} material={m.steel}>
          <boxGeometry args={[1, 4, 2.6]} />
        </mesh>
        <AdSurface id="kiosk" surface="kiosk" width={2.4} position={[-0.02, 2, 0]} glow={0.45} />
      </group>
      <Cafe m={m} z={12} />
      <People m={m} />
      {palms.map((z) => <Palm key={z} m={m} position={[PROMENADE.from + 9, QUAY.top, z]} />)}
      {palms.map((z) => <Lamp key={z} m={m} position={[PROMENADE.from + 1.2, QUAY.top, z + 9]} />)}
      <Car m={m} color="#e8e8e8" position={[ROAD.from + 2.8, QUAY.top, -70]} heading={1} />
      <Car m={m} color="#c0392b" position={[ROAD.from + 2.8, QUAY.top, -22]} heading={1} />
      <Car m={m} color="#34495e" position={[ROAD.to - 2.8, QUAY.top, -48]} heading={-1} />
      <Car m={m} color="#16a085" position={[ROAD.to - 2.8, QUAY.top, 30]} heading={-1} />
      <Car m={m} color="#f39c12" position={[ROAD.from + 2.8, QUAY.top, 62]} heading={1} />
      <Bus m={m} surface="bus-quay" position={[ROAD.from + 2.8, QUAY.top, -2]} heading={1} />
      <MooredYachts slots={slots} />
      <Breakwater m={m} />
    </group>
  );
});

/** Start pin, start boat end and the windward mark, metres from the yacht. */
const SPONSOR_MARKS = [[26, -14], [26, 6], [150, -6]] as const;

/** The sponsor's course for its race: a start line of two marks ahead of the yacht and a mark under the bridge. */
export function SponsorCourse() {
  const paint = useMemo(() => ({
    hull: new THREE.MeshStandardMaterial({ color: SPONSOR, roughness: 0.55 }),
    band: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 }),
    pole: new THREE.MeshStandardMaterial({ color: "#5d6a73", roughness: 0.6, metalness: 0.4 }),
  }), []);
  useEffect(() => () => Object.values(paint).forEach((x) => x.dispose()), [paint]);
  return (
    <>
      {SPONSOR_MARKS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.9, 0]} material={paint.hull} castShadow>
            <cylinderGeometry args={[1.1, 1.3, 2.4, 20]} />
          </mesh>
          <mesh position={[0, 1.4, 0]} material={paint.band}>
            <cylinderGeometry args={[1.12, 1.15, 0.4, 20]} />
          </mesh>
          <mesh position={[0, 3.6, 0]} material={paint.pole}>
            <cylinderGeometry args={[0.06, 0.08, 2.4, 6]} />
          </mesh>
          <AdSurface id="buoy" width={2.6} position={[-0.02, 4, 1.3]} glow={0.3} />
        </group>
      ))}
    </>
  );
}
