'use client';

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MOUSE, TOUCH, type Group, type PerspectiveCamera } from "three";
import type { OrbitControls } from "three-stdlib";
import { applySailingCameraPose, createSailingOrbitControls } from "../../simulator-3d/orbit-controls";
import { FREE_CAMERA, TRANSITION_MS, blendPose, keepInHarbour, type HarbourPose, type Vec3 } from "./harbour-plan";

const HARBOUR_ORBIT = {
  enablePan: true,
  screenSpacePanning: false,
  minDistance: FREE_CAMERA.minDistance,
  maxDistance: FREE_CAMERA.maxDistance,
  mouseButtons: { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN },
  touches: { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN },
};

/**
 * The harbour's camera. A free camera (owner 2026-12-02): one finger turns around the
 * point looked at, two fingers zoom and move, a mouse turns, zooms with the wheel and
 * moves with the right button. A view (or the same view pressed again, a new `shot`)
 * glides there in 1.2 s, instantly with reduced motion; the waterfront group slides
 * along the course with the pose's `shift`, so the yacht itself stays where it is.
 */
export function HarbourCamera({ pose, shot, worldRef, onFree }: { pose: HarbourPose; shot: number; worldRef: RefObject<Group | null>; onFree?: () => void }) {
  const { camera, gl, invalidate } = useThree();
  const still = typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const controls = useRef<OrbitControls | null>(null);
  const freed = useRef(onFree);
  useLayoutEffect(() => { freed.current = onFree; }, [onFree]);
  const shift = useRef(pose.shift);
  // The first frame snaps to the first view.
  const move = useRef<{ from: HarbourPose; to: HarbourPose; startedAt: number } | null>({ from: pose, to: pose, startedAt: -Infinity });

  useEffect(() => {
    const binding = createSailingOrbitControls(camera as PerspectiveCamera, gl.domElement);
    const orbit = binding.controls;
    Object.assign(orbit, HARBOUR_ORBIT);
    orbit.enabled = !move.current;
    controls.current = orbit;
    const repaint = () => invalidate();
    const start = () => freed.current?.();
    orbit.addEventListener("change", repaint);
    orbit.addEventListener("start", start);
    return () => { orbit.removeEventListener("change", repaint); orbit.removeEventListener("start", start); controls.current = null; binding.dispose(); };
  }, [camera, gl.domElement, invalidate]);

  useLayoutEffect(() => {
    const orbit = controls.current;
    const here: HarbourPose = orbit
      ? { shift: shift.current, position: camera.position.toArray() as unknown as Vec3, target: orbit.target.toArray() as unknown as Vec3, fov: (camera as PerspectiveCamera).fov }
      : pose;
    move.current = { from: here, to: pose, startedAt: still ? -Infinity : performance.now() };
    if (orbit) orbit.enabled = false;
  }, [pose, shot, still, camera]);

  useFrame(() => {
    const orbit = controls.current;
    if (!orbit) return;
    const perspective = camera as PerspectiveCamera;
    const glide = move.current;
    // Every frame: the waterfront mounts after its models load, later than the first glide.
    if (worldRef.current) worldRef.current.position.x = shift.current;
    if (glide) {
      const t = (performance.now() - glide.startedAt) / TRANSITION_MS;
      const now = t >= 1 ? glide.to : blendPose(glide.from, glide.to, t);
      shift.current = now.shift;
      if (worldRef.current) worldRef.current.position.x = now.shift;
      perspective.far = Math.max(perspective.far, 4000);
      if (t >= 1) {
        applySailingCameraPose(perspective, orbit, { position: perspective.position.set(...now.position).clone(), target: orbit.target.set(...now.target).clone(), fov: now.fov });
        move.current = null;
        orbit.enabled = true;
        return;
      }
      perspective.position.set(...now.position);
      orbit.target.set(...now.target);
      perspective.fov = now.fov;
      perspective.lookAt(orbit.target);
      perspective.updateProjectionMatrix();
      return;
    }
    orbit.update();
    const [dx, dy, dz] = keepInHarbour(orbit.target.toArray() as unknown as Vec3);
    if (dx || dy || dz) { orbit.target.set(orbit.target.x + dx, orbit.target.y + dy, orbit.target.z + dz); perspective.position.set(perspective.position.x + dx, perspective.position.y + dy, perspective.position.z + dz); orbit.update(); }
  });
  return null;
}
