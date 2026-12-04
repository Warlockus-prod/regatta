'use client';

import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Mesh } from "three";
import type { Language } from "../../../lib/product/catalog";
import { BOARD_RUN_START, BOARD_SAMPLE_MS, BOARD_VIEW_SAMPLES, observeBoard, type BoardRun } from "../board-viewability";
import type { BoardCreative } from "../FloatingBoard";
import { createProbe, listOccluders, measureSurface, type SurfaceProbe } from "../surface-probe";
import { HarbourHubContext, type HarbourHub, type SurfaceEntry } from "./HarbourFront";
import type { HarbourSurfaceId, SurfaceReading } from "./harbour-plan";

/**
 * Measures every registered harbour surface five times a second by the same rule as the
 * floating board (IAB/MRC: 1.5% of the screen, up to 55 degrees, five samples in a row).
 * Each surface counts once per creative; `onCounted` fires on the sample that completes
 * the run. Readings go to the overlay through `onReadings`, never through React state here.
 */
export function HarbourMeter({ lang, billboard, onReadings, onCounted, onImageReady, children }: {
  lang: Language;
  billboard: BoardCreative | null;
  onReadings: (readings: readonly SurfaceReading[]) => void;
  onCounted: (surface: HarbourSurfaceId, creative: string, ssp: boolean) => void;
  onImageReady: (adId: string) => void;
  children: ReactNode;
}) {
  const { camera, scene, size } = useThree();
  const entries = useRef(new Map<HarbourSurfaceId, SurfaceEntry>());
  // Runs outlive a surface's re-registration (a new hub when the SSP answers): one count per surface and creative.
  const runs = useRef(new Map<string, BoardRun>());
  const probes = useRef(new Map<HarbourSurfaceId, SurfaceProbe>());
  const lastSample = useRef(0);
  const occluders = useRef({ list: [] as Mesh[], listedAt: -Infinity });
  const callbacks = useRef({ onReadings, onCounted, onImageReady });
  useLayoutEffect(() => { callbacks.current = { onReadings, onCounted, onImageReady }; }, [onReadings, onCounted, onImageReady]);

  const hub = useMemo<HarbourHub>(() => ({
    lang,
    billboard,
    register(id, entry) {
      entries.current.set(id, entry);
      return () => { if (entries.current.get(id) === entry) entries.current.delete(id); };
    },
    onImageReady: adId => callbacks.current.onImageReady(adId),
  }), [lang, billboard]);

  useFrame(() => {
    const now = performance.now();
    if (now - lastSample.current < BOARD_SAMPLE_MS) return;
    lastSample.current = now;
    if (now - occluders.current.listedAt > 2000) { occluders.current = { list: listOccluders(scene), listedAt: now }; }
    const readings: SurfaceReading[] = [];
    for (const [id, entry] of entries.current) {
      let probe = probes.current.get(id);
      if (!probe) { probe = createProbe(); probes.current.set(id, probe); }
      const key = `${id}:${entry.creative}`;
      const previous = runs.current.get(key) ?? BOARD_RUN_START;
      const sample = measureSurface({ plane: entry.mesh, width: entry.width, height: entry.height, camera, viewport: size, occluders: occluders.current.list, probe, imageReady: true });
      const run = observeBoard(previous, sample.viewable, now);
      runs.current.set(key, run);
      if (run.counted && !previous.counted) callbacks.current.onCounted(id, entry.creative, entry.ssp);
      readings.push({
        id,
        status: run.counted ? "counted" : sample.viewable ? "viewable" : "out",
        streak: Math.min(run.streak, BOARD_VIEW_SAMPLES),
        visibleShare: sample.visibleShare,
        angleDeg: sample.angleDeg,
        occluded: sample.occluded,
        distance: sample.distance,
        ssp: entry.ssp,
      });
    }
    callbacks.current.onReadings(readings);
  });

  return <HarbourHubContext.Provider value={hub}>{children}</HarbourHubContext.Provider>;
}
