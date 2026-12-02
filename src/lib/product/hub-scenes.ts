// Package 32, stage C (owner 2026-11-13: nothing present in one section and missing in the next):
// every tab opens with a frame of the real 3D scene: Learn, Practice, Race and the Menu, four
// different frames (audit 2026-11-28, finding 6: Race no longer repeats the Home picture, and
// its frame has no unexplained pink sector). Home has the bay photo (home-entry.ts).
// The site and the app show the same frames (scripts/capture-hub-scenes.mjs writes both files).
// No "@/..." import here: the app reads this module through Metro's watched folders.
import { words } from "./catalog";
import type { SailingSubjectId } from "../../data/sailing-visuals";

/** Width and height of the site's files; the app's copies are 960 x 480, the same 2:1. */
export const HUB_SCENE_SIZE = { width: 1200, height: 600 } as const;

export const HUB_SCENES = {
  learn: {
    web: "/design-v3/hub-learn.webp",
    alt: words("Яхта идет галфвиндом, стрелки показывают ветер", "A yacht on a beam reach, arrows show the wind", "Jacht płynie półwiatrem, strzałki pokazują wiatr",
      "Un velero navega de través, las flechas muestran el viento", "Un voilier au travers, les flèches montrent le vent", "Eine Yacht auf Halbwindkurs, Pfeile zeigen den Wind",
      "Una barca al traverso, le frecce mostrano il vento"),
  },
  practice: {
    web: "/design-v3/hub-practice.webp",
    alt: words("Яхта сверху: экипаж у штурвала, паруса и стрелки ветра", "A yacht from above: the crew at the wheel, the sails and the wind arrows", "Jacht z góry: załoga przy kole sterowym, żagle i strzałki wiatru",
      "Un velero desde arriba: la tripulación a la rueda, las velas y las flechas del viento", "Un voilier vu d'en haut : l'équipage à la barre, les voiles et les flèches du vent", "Eine Yacht von oben: die Crew am Steuerrad, die Segel und die Windpfeile",
      "Una barca vista dall'alto: l'equipaggio alla ruota, le vele e le frecce del vento"),
  },
  race: {
    web: "/design-v3/hub-race.webp",
    alt: words("Яхты идут бейдевиндом к знаку, вдали берег", "Yachts sail close-hauled to the mark, the shore in the distance", "Jachty płyną bajdewindem do znaku, w oddali brzeg",
      "Veleros de ceñida hacia la baliza, la costa al fondo", "Des voiliers au près vers la bouée, la côte au loin", "Yachten am Wind auf dem Weg zur Tonne, in der Ferne die Küste",
      "Barche di bolina verso la boa, la costa in lontananza"),
  },
  library: {
    web: "/design-v3/hub-menu.webp",
    alt: words("Яхты у стартовой линии перед берегом", "Yachts at the start line off the shore", "Jachty przy linii startu na tle brzegu",
      "Veleros en la línea de salida frente a la costa", "Des voiliers sur la ligne de départ devant la côte", "Yachten an der Startlinie vor der Küste",
      "Barche sulla linea di partenza davanti alla costa"),
  },
} as const;
export type HubSceneId = keyof typeof HUB_SCENES;

/**
 * The picture in the row of each sailing course of the Learn tab (destination ids of catalog.ts,
 * the non-certificate ones). Audit 2026-11-28, finding 8: the lessons of "From scratch" had a
 * picture in their rows and the Learn list had none. Every row now shows a frame of the same 3D
 * scene, a different subject each: what the course starts with or is about. The exam courses
 * (radio, motorboat) are not sailing subjects and keep a text row in their group. The frames are
 * the subjects' pictures of src/data/sailing-visuals.ts (its test holds the path and the size to
 * them); they are named here so the hubs do not load that whole registry.
 */
export const LEARN_ROW_SUBJECTS: Readonly<Record<string, SailingSubjectId>> = {
  course: "true-wind", sails: "close-hauled", quick: "vmg", rules: "port-vs-starboard", tactics: "mark-rounding", points: "broad-reach",
};

/** The small picture of a sailing course row on the Learn tab, or null. */
export function learnRowThumb(destinationId: string): { src: string; width: number; height: number; subject: SailingSubjectId } | null {
  if (!Object.prototype.hasOwnProperty.call(LEARN_ROW_SUBJECTS, destinationId)) return null;
  const subject = LEARN_ROW_SUBJECTS[destinationId]!;
  return { src: `/learning/subjects/${subject}.webp`, width: 640, height: 480, subject };
}
