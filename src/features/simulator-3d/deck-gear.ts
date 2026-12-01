import * as THREE from "three";
import { createRopeLines, sagPoints, type RopeLines } from "./rope";
import type { HighlightId } from "./highlight";
export type { HighlightId } from "./highlight";

/**
 * Deck gear the GLB does not carry, drawn so the sail lessons can show what
 * they name (audit 2026-11-28, finding 3): the jib lead cars on their tracks,
 * the main halyard from the masthead through a clutch at the aft end of the
 * coachroof, and a highlight ring that points at one detail in a lesson frame.
 * Model space as in Yacht.tsx: +X bow, +Y up, +Z starboard.
 */

/** Rope colour of the main halyard: a white-and-blue braid, unlike the sheets. */
export const HALYARD_COLOR = "#5f8fd0";
/** The ring that points at a detail. Orange reads on white cloth, teak and the sea. */
export const HIGHLIGHT_COLOR = "#ff6a00";

/** Coachroof gear. Roof top 2.18 m over x -0.9..3.7, half-width 1.15; the sprayhood starts at x -0.25. */
export const DECK_GEAR = {
  /** Jib lead car, the sheet's turning point (z times the side). */
  leadCar: [1.0, 2.215, 1.0],
  leadTrack: { from: 0.45, to: 1.55 },
  /** Halyard clutch just forward of the sprayhood, starboard of the companionway. */
  clutch: [-0.05, 2.215, 0.42],
  /** Jib sheet clutch (stopper) at the aft end of the roof, outboard of the sprayhood: the sheet
   * runs through it to the winch (z times the side; Yacht.tsx JIB_SHEET_ROUTE.roofAft). */
  sheetClutch: [-0.85, 2.215, 1.0],
  /** Primary winch drum centre (z times the side), radius and height of the wraps. */
  winch: { centre: [-3.4, 1.29, 1.15], radius: 0.098, low: 1.24, high: 1.34 },
  /** Main halyard: down the aft side of the mast (x 0.3, radius 0.13) to its foot, then aft. */
  halyard: [[0.16, 19.55, 0.07], [0.16, 2.55, 0.07], [0.12, 2.24, 0.12], [-0.05, 2.25, 0.42], [-0.3, 2.22, 0.46]],
} as const;


/** Points of a sheet wrapped clockwise (seen from above) round a winch drum:
 * from the side that faces `from`, `turns` times, climbing the drum. */
export function winchWrapPoints(side: number, from: THREE.Vector3, turns: number, out: THREE.Vector3[] = []) {
  const { centre, radius, low, high } = DECK_GEAR.winch;
  const cx = centre[0], cz = centre[2] * side;
  const start = Math.atan2(from.z - cz, from.x - cx);
  const steps = Math.max(2, Math.round(turns * 10));
  out.length = steps + 1;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps, angle = start + s * turns * Math.PI * 2;
    out[i] = (out[i] ?? new THREE.Vector3()).set(cx + radius * Math.cos(angle), low + (high - low) * s, cz + radius * Math.sin(angle));
  }
  return out;
}

export interface DeckGear {
  group: THREE.Group;
  halyard: RopeLines;
  /** The highlight drawn last ("" for none), so an idle yacht skips the ring work. */
  highlightKey: string;
  /** Where a highlight ring goes for this detail, in model space; null when it has no single spot. */
  spot(id: HighlightId, lee: number, out: THREE.Vector3): { at: THREE.Vector3; radius: number } | null;
  /** Rings around the highlighted details, facing the camera (`right` and `up` in model space). */
  ring(spots: readonly { at: THREE.Vector3; radius: number }[], right: THREE.Vector3, up: THREE.Vector3): void;
  /** Draw the halyard bright and wide when the lesson is about it. */
  emphasiseHalyard(on: boolean): void;
  dispose(): void;
}

export function createDeckGear(nodes: boolean): DeckGear {
  const group = new THREE.Group();
  group.name = "Deck_Gear";
  const metal = new THREE.MeshStandardMaterial({ color: "#7f939c", metalness: 0.7, roughness: 0.38 });
  const car = new THREE.MeshStandardMaterial({ color: "#25bace", metalness: 0.35, roughness: 0.45 });
  const black = new THREE.MeshStandardMaterial({ color: "#2a2f33", metalness: 0.2, roughness: 0.6 });
  const geometries: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number) => { const g = new THREE.BoxGeometry(w, h, d); geometries.push(g); return g; };
  const { leadCar, leadTrack, clutch } = DECK_GEAR;
  for (const side of [-1, 1]) {
    const track = new THREE.Mesh(box(leadTrack.to - leadTrack.from, 0.02, 0.035), metal);
    track.position.set((leadTrack.from + leadTrack.to) / 2, 2.19, leadCar[2] * side);
    const slider = new THREE.Mesh(box(0.16, 0.045, 0.07), car);
    slider.position.set(leadCar[0], leadCar[1], leadCar[2] * side);
    track.name = "Jib_Lead_Track"; slider.name = "Jib_Lead_Car";
    group.add(track, slider);
  }
  const stopperAt = (name: string, x: number, y: number, z: number) => {
    const stopper = new THREE.Mesh(box(0.2, 0.06, 0.07), black);
    stopper.position.set(x, y, z);
    stopper.name = name;
    const lever = new THREE.Mesh(box(0.09, 0.02, 0.06), metal);
    lever.position.set(x - 0.05, y + 0.04, z);
    lever.rotation.z = 0.35;
    group.add(stopper, lever);
  };
  stopperAt("Halyard_Clutch", clutch[0], clutch[1], clutch[2]);
  const { sheetClutch } = DECK_GEAR;
  for (const side of [-1, 1]) stopperAt("Sheet_Clutch", sheetClutch[0], sheetClutch[1], sheetClutch[2] * side);

  const halyard = createRopeLines("Main_Halyard", 8, HALYARD_COLOR, 1.6, nodes);
  const route = DECK_GEAR.halyard.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  halyard.begin();
  halyard.polyline(route.slice(0, 4));
  // The tail hangs a little from the clutch into the cockpit under the sprayhood.
  halyard.polyline(sagPoints(route[3], route[4], 0.03, 2));
  halyard.end();
  group.add(halyard.object);

  const rings = createRopeLines("Highlight_Ring", 3 * 40, HIGHLIGHT_COLOR, 3.5, nodes);
  rings.object.material.depthTest = false;
  rings.object.material.transparent = true;
  rings.object.renderOrder = 10;
  group.add(rings.object);
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const halyardMaterial = halyard.object.material as THREE.Material & { color: THREE.Color; linewidth: number };

  return {
    group,
    halyard,
    highlightKey: "",
    spot(id, lee, out) {
      switch (id) {
        case "jib-lead": return { at: out.set(leadCar[0], leadCar[1], leadCar[2] * lee), radius: 0.32 };
        case "winch": return { at: out.set(DECK_GEAR.winch.centre[0], 1.3, DECK_GEAR.winch.centre[2] * lee), radius: 0.3 };
        case "clutch": return { at: out.set(DECK_GEAR.sheetClutch[0], DECK_GEAR.sheetClutch[1], DECK_GEAR.sheetClutch[2] * lee), radius: 0.24 };
        case "wheel": return { at: out.set(-4.3, 2.29, 0), radius: 0.55 };
        default: return null;
      }
    },
    ring(spots, right, up) {
      rings.begin();
      for (const { at, radius } of spots) {
        for (let i = 0; i < 40; i++) {
          const t0 = (i / 40) * Math.PI * 2, t1 = ((i + 1) / 40) * Math.PI * 2;
          a.copy(at).addScaledVector(right, radius * Math.cos(t0)).addScaledVector(up, radius * Math.sin(t0));
          b.copy(at).addScaledVector(right, radius * Math.cos(t1)).addScaledVector(up, radius * Math.sin(t1));
          rings.segment(a, b);
        }
      }
      rings.end();
    },
    emphasiseHalyard(on) {
      halyardMaterial.color.set(on ? HIGHLIGHT_COLOR : HALYARD_COLOR);
      halyardMaterial.linewidth = on ? 3.5 : 1.6;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      metal.dispose(); car.dispose(); black.dispose();
      halyard.dispose(); rings.dispose();
      group.removeFromParent();
    },
  };
}
