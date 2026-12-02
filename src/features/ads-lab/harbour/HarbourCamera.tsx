'use client';

import { useLayoutEffect, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3, type Group, type PerspectiveCamera } from "three";
import { TRANSITION_MS, blendPose, type HarbourPose } from "./harbour-plan";

/**
 * The harbour's camera: a fixed pose per view, and a short eased move between two
 * views (instant with reduced motion). The waterfront group slides along the course
 * with the pose's `shift`, so the yacht itself stays where the scene keeps it.
 */
export function HarbourCamera({ pose, worldRef }: { pose: HarbourPose; worldRef: RefObject<Group | null> }) {
  const still = typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const move = useRef({ from: pose, to: pose, startedAt: -Infinity, current: pose });
  const target = useRef(new Vector3());
  useLayoutEffect(() => {
    const state = move.current;
    if (state.to === pose) return;
    move.current = { from: state.current, to: pose, startedAt: still ? -Infinity : performance.now(), current: state.current };
  }, [pose, still]);
  useFrame(({ camera: active }) => {
    const camera = active as PerspectiveCamera;
    const state = move.current;
    const t = (performance.now() - state.startedAt) / TRANSITION_MS;
    const now = t >= 1 ? state.to : blendPose(state.from, state.to, t);
    state.current = now;
    if (worldRef.current) worldRef.current.position.x = now.shift;
    camera.position.set(...now.position);
    camera.fov = now.fov;
    camera.far = Math.max(camera.far, 4000);
    camera.lookAt(target.current.set(...now.target));
    camera.updateProjectionMatrix();
  });
  return null;
}
