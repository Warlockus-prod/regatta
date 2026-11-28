'use client';

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { OrbitControls } from "three-stdlib";
import { applySailingCameraPose, createSailingOrbitControls, type SailingCameraPose } from "./orbit-controls";
import { stageAspect, type StageWindow } from "../trainer-controls/stage";

/** Shared direct camera manipulation. Presets fit once; live boat updates never
 * overwrite a learner's orbit or pinch. Resizing retains an adjusted view. */
export function SailingCameraRig({ poseForAspect, revision = 0, minDistance = 9, maxDistance = 240, stage = null }: {
  poseForAspect: (aspect: number) => SailingCameraPose;
  revision?: number; minDistance?: number; maxDistance?: number;
  /** Package 32 stage B: on a phone the canvas also covers the area under the controls; the boat is fitted into this free window. */
  stage?: StageWindow | null;
}) {
  const { camera, gl, size, get, set, invalidate } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const adjusted = useRef(false);
  const fitted = useRef<{ pose: typeof poseForAspect; revision: number } | null>(null);
  useEffect(() => {
    const binding = createSailingOrbitControls(camera, gl.domElement);
    controls.current = binding.controls;
    const previous = get().controls;
    set({ controls: binding.controls });
    const started = () => { adjusted.current = true; };
    const changed = () => invalidate();
    binding.controls.addEventListener("start", started);
    binding.controls.addEventListener("change", changed);
    return () => {
      binding.controls.removeEventListener("start", started); binding.controls.removeEventListener("change", changed);
      if (get().controls === binding.controls) set({ controls: previous });
      controls.current = null; fitted.current = null; binding.dispose();
    };
  }, [camera, gl.domElement, get, set, invalidate]);
  useEffect(() => {
    if (!controls.current) return;
    controls.current.minDistance = minDistance; controls.current.maxDistance = maxDistance;
  }, [minDistance, maxDistance]);
  useEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    const changed = fitted.current?.pose !== poseForAspect || fitted.current?.revision !== revision;
    if (!changed && adjusted.current) return;
    applySailingCameraPose(camera, orbit, poseForAspect(stageAspect(size, stage)));
    fitted.current = { pose: poseForAspect, revision }; adjusted.current = false;
    // The canvas width and height are the trigger, not the size object R3F renews each resize.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, poseForAspect, revision, size.width, size.height, stage]);
  useFrame(() => controls.current?.update());
  return null;
}
