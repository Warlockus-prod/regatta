import * as THREE from "three";
import { mainsheetPath, travelerPoint } from "../rig/layout";
import { RIG_PASSPORT as P, toGlb } from "../rig/passport";
import type { YachtState } from "../../simulator-3d/types";
import { vangGeometry } from "../rig/vang";
import { createRopeLines, ROPE_COLOR, sagPoints } from "../../simulator-3d/rope";

/** Owned procedural teaching fittings. No edits to cached GLB geometry.
 * Equipment operation/ratchets are not implemented by these visual blocks.
 * Ropes are drawn with a constant on-screen width (rope.ts), so the tackle
 * reads on a phone as well as on a desktop.
 */
const SPAN_PIECES = 4;
export function createTrimRig(model: THREE.Object3D, nodes = false) {
  const main = model.getObjectByName("MainRig"), boom = model.getObjectByName("Boom");
  const originalParent = boom?.parent;
  const pitch = new THREE.Group(); pitch.name = "Teaching_BoomPitch";
  if (main && boom && originalParent === main) { main.add(pitch); pitch.add(boom); }
  const fittings = new THREE.Group(); fittings.name = "Teaching_MainTackle";
  const metal = new THREE.MeshStandardMaterial({ color: "#6e8996", metalness: .7, roughness: .4 });
  const accent = new THREE.MeshStandardMaterial({ color: "#25bace", metalness: .35, roughness: .45 });
  const rail = new THREE.Mesh(new THREE.BoxGeometry(.08, .07, 1.6), metal);
  rail.position.set(...toGlb(travelerPoint(0)));
  const car = new THREE.Mesh(new THREE.BoxGeometry(.23, .10, .18), accent);
  const block = new THREE.Mesh(new THREE.BoxGeometry(.27, .11, .08), metal);
  const ropes = createRopeLines("Teaching_Mainsheet", P.mainsheet.parts * SPAN_PIECES, ROPE_COLOR.mainsheet, 1.6, nodes);
  const vang = createRopeLines("Teaching_SoftVang", P.vangLayout.parts * 2, ROPE_COLOR.vang, 1.4, nodes);
  fittings.add(rail, car, block, ropes.object, vang.object); fittings.visible = false; model.add(fittings);
  const from = new THREE.Vector3(), to = new THREE.Vector3(), points: THREE.Vector3[] = [];
  return {
    update(trim: YachtState["mainTrim"]) {
      fittings.visible = Boolean(trim);
      pitch.rotation.z = -(trim?.pose.rise ?? 0) * Math.PI / 180;
      if (!trim) return;
      const path = mainsheetPath(trim.pose, trim.traveler);
      car.position.set(...toGlb(travelerPoint(trim.traveler)));
      block.position.set(...toGlb(path[1]));
      // Slack shows as visible sag instead of taut-looking spans.
      const sag = Math.min(.4, trim.slack / P.mainsheet.parts * .3);
      ropes.begin();
      for (let i = 0; i < P.mainsheet.parts; i++) {
        from.set(...toGlb(path[i * 2])); to.set(...toGlb(path[i * 2 + 1]));
        ropes.polyline(sagPoints(from, to, sag, SPAN_PIECES, points));
      }
      ropes.end();
      const { upper, lower } = vangGeometry(trim.pose);
      const vangSag = Math.min(.25, (trim.vangSlack ?? .15) * .7);
      vang.begin();
      for (let i = 0; i < P.vangLayout.parts; i++) {
        const offset = (i - 1.5) * .02;
        from.set(...toGlb({ ...lower, starboard: lower.starboard + offset }));
        to.set(...toGlb({ ...upper, starboard: upper.starboard + offset }));
        // Sagged at its middle only: the eased tackle must still clear the cabin roof.
        vang.polyline(sagPoints(from, to, vangSag, 2, points));
      }
      vang.end();
    },
    dispose() {
      if (boom && originalParent && boom.parent === pitch) originalParent.add(boom);
      pitch.removeFromParent(); fittings.removeFromParent();
      for (const mesh of [rail, car, block]) mesh.geometry.dispose();
      metal.dispose(); accent.dispose(); ropes.dispose(); vang.dispose();
    },
  };
}
