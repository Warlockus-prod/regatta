'use client';

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { SRGBColorSpace, Texture, Vector3, type Group, type Mesh } from "three";
import { BOARD_RUN_START, BOARD_SAMPLE_MS, boardSize, observeBoard, type BoardRun } from "./board-viewability";
import { createProbe, listOccluders, measureSurface, type SurfaceMeasure } from "./surface-probe";

export interface BoardCreative { readonly id: string; readonly src: string; readonly width: number; readonly height: number }
export interface BoardReading extends SurfaceMeasure {
  readonly streak: number;
  readonly counted: boolean;
}

/** Abeam and a little ahead of the yacht, inside the narrow portrait frame of the race camera. */
const BOARD_POSITION = new Vector3(15, 0, -14);
/** Turned towards the approaching leg: the race camera stands about 69 m astern of the yacht. */
const BOARD_YAW = Math.atan2(-84, 14);
const PONTOON_HEIGHT = .9;
const POST_HEIGHT = 1.2;

/**
 * One floating board with a real image. It counts as seen only by measurement;
 * `onCounted` fires once per creative, on the sample that completes the run.
 */
export function FloatingBoard({ creative, area, onReading, onImageReady, onCounted }: {
  creative: BoardCreative | null;
  area: number;
  onReading: (reading: BoardReading) => void;
  onImageReady: (id: string) => void;
  onCounted: (id: string) => void;
}) {
  const { camera, scene, size, gl } = useThree();
  const [texture, setTexture] = useState<{ id: string; map: Texture } | null>(null);
  const group = useRef<Group>(null);
  const face = useRef<Mesh>(null);
  const run = useRef<BoardRun>(BOARD_RUN_START);
  const lastSample = useRef(0);
  const rays = useRef({ probe: createProbe(), occluders: [] as Mesh[], listedAt: -Infinity });
  const still = useMemo(() => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches), []);

  useEffect(() => {
    run.current = BOARD_RUN_START;
    if (!creative) return;
    let live = true;
    const image = new Image();
    image.onload = () => {
      if (!live) return;
      const map = new Texture(image);
      map.colorSpace = SRGBColorSpace;
      // The sailing renderer is three's WebGPURenderer (with its WebGL2 backend): no `capabilities` there.
      map.anisotropy = Math.min(8, (gl as unknown as { getMaxAnisotropy?: () => number }).getMaxAnisotropy?.() ?? 1);
      map.needsUpdate = true;
      setTexture({ id: creative.id, map });
      onImageReady(creative.id);
    };
    image.onerror = () => { if (live) setTexture(null); };
    image.src = creative.src;
    return () => { live = false; image.onload = null; image.onerror = null; };
  }, [creative, gl, onImageReady]);
  useEffect(() => () => texture?.map.dispose(), [texture]);

  const aspect = creative ? creative.width / creative.height : 2;
  const { width, height } = boardSize(aspect, area);
  const faceY = PONTOON_HEIGHT + POST_HEIGHT + height / 2;

  useFrame(({ clock }) => {
    const root = group.current, plane = face.current;
    if (!root || !plane) return;
    if (!still) {
      const t = clock.elapsedTime;
      root.position.y = Math.sin(t * .7) * .12;
      root.rotation.x = Math.sin(t * .53) * .012;
    }
    const now = performance.now();
    if (now - lastSample.current < BOARD_SAMPLE_MS) return;
    lastSample.current = now;

    const state = rays.current;
    if (now - state.listedAt > 2000) { state.listedAt = now; state.occluders = listOccluders(scene, [root]); }
    const sample = measureSurface({ plane, width, height, camera, viewport: size, occluders: state.occluders, probe: state.probe, imageReady: Boolean(creative && texture?.id === creative.id) });
    const before = run.current.counted;
    run.current = observeBoard(run.current, sample.viewable, now);
    if (run.current.counted && !before && creative) onCounted(creative.id);
    onReading({ ...sample, streak: run.current.streak, counted: run.current.counted });
  });

  return <group ref={group} position={[BOARD_POSITION.x, 0, BOARD_POSITION.z]} rotation={[0, BOARD_YAW, 0]}>
    <mesh position={[0, PONTOON_HEIGHT / 2 - .2, 0]}><boxGeometry args={[width + 2, PONTOON_HEIGHT + .4, 4]} /><meshStandardMaterial color="#2c3f4a" roughness={.8} /></mesh>
    {[-.4, .4].map(x => <mesh key={x} position={[x * width, PONTOON_HEIGHT + POST_HEIGHT / 2, -.12]}><cylinderGeometry args={[.16, .16, POST_HEIGHT + .4, 8]} /><meshStandardMaterial color="#63757e" /></mesh>)}
    <mesh ref={face} position={[0, faceY, 0]}>
      <planeGeometry args={[width, height]} />
      {texture && creative && texture.id === creative.id
        ? <meshBasicMaterial key={texture.id} map={texture.map} toneMapped={false} />
        : <meshStandardMaterial color="#8d9ba3" />}
    </mesh>
    <mesh position={[0, faceY, -.06]} rotation={[0, Math.PI, 0]}><planeGeometry args={[width + .3, height + .3]} /><meshStandardMaterial color="#455967" /></mesh>
  </group>;
}
