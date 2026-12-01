/** Details of the 3D yacht a lesson picture can ring (deck-gear.ts draws the
 * ring). A module of its own, without three.js, so the trainer page reads
 * `?highlight=` without loading the scene code. */
export type HighlightId = "halyard" | "jib-lead" | "winch" | "clutch" | "mainsheet" | "telltales" | "wheel" | "vang" | "outhaul";
export const HIGHLIGHT_IDS: readonly HighlightId[] = ["halyard", "jib-lead", "winch", "clutch", "mainsheet", "telltales", "wheel", "vang", "outhaul"];
