// Package 32: frames of the real 3D scene for the sailing subjects (points of sail, turns, wind,
// trim) and for the lessons and trainer exercises that show one.
//   BASE_URL=http://localhost:3000 node scripts/capture-subject-frames.mjs <out dir> [--only id,id]
// Opens the sail trim trainer in the state each picture shows (its own deep link:
// ?twa=&tws=&tack=&main=&jib=&reef=&camera=&highlight=), hides the controls, waits for the scene
// and saves an 800x600 frame centred on the boat's window (a narrow one for a third of a picture). scripts/build-subject-visuals.mjs turns the frames
// into the shipped pictures; it refuses a registry id without a picture.
// The scene is drawn by the browser's GPU (headless, ANGLE Metal on a Mac). Without one, pass
// GL=swiftshader: the software renderer works, more slowly and with harsher glitter on the water.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const out = process.argv[2];
if (!out) { console.error("usage: node scripts/capture-subject-frames.mjs <out dir> [--only id,id]"); process.exit(2); }
const onlyAt = process.argv.indexOf("--only");
const only = onlyAt > 0 ? process.argv[onlyAt + 1].split(",") : null;
mkdirSync(out, { recursive: true });

/**
 * What each picture shows, as the trainer's link parameters. Without main= and jib= the trainer
 * trims the sails for the course itself. A pair [before, after] makes a picture of two halves
 * and a triple [before, during, after] one of three thirds (a change of course cannot be shown
 * in one frame). camera=course and camera=chart are fixed to the true wind, which blows from the
 * top of the picture, so the yacht turns on the picture as its course changes (audit 2026-11-28,
 * finding 2); highlight= rings the detail a lesson is about (finding 3).
 */
export const SUBJECT_FRAMES = {
  // Points of sail and turns, all from the same wind-fixed high three-quarter camera.
  "in-irons": "twa=3&camera=course", "close-hauled": "twa=45&camera=course", "beam-reach": "twa=90&camera=course",
  "broad-reach": "twa=135&camera=course", running: "twa=178&main=85&jib=80&camera=course",
  tacking: ["twa=45&tack=p&camera=turn", "twa=0&camera=turn", "twa=45&tack=s&camera=turn"],
  jibing: ["twa=150&tack=p&camera=turn", "twa=180&main=85&jib=80&camera=turn", "twa=150&tack=s&camera=turn"],
  // Wind.
  "true-wind": "twa=90&camera=chart",
  "apparent-wind": "twa=60&tws=14&camera=sails",
  windward: "twa=60&tws=16&camera=whole",
  leeward: "twa=60&tws=16&camera=deck",
  gust: "twa=50&tws=24&camera=whole",
  lull: "twa=50&tws=5&camera=whole",
  "wind-shift": ["twa=45", "twa=28&main=18&jib=20"],
  // Trim.
  trim: ["twa=90&main=8&jib=10", "twa=90"],
  halyard: "twa=90&tws=8&camera=sails&highlight=halyard",
  "luff-sail": "twa=45&tws=10&camera=sails",
  leech: "twa=100&tws=10&camera=stern",
  heeling: "twa=60&tws=16&main=14&jib=16&camera=stern",
  slot: "twa=50&tws=12&camera=stern",
  luffing: ["twa=90", "twa=48"],
  "bearing-away": ["twa=60", "twa=125"],
  // Lessons of "Working with sails" that have no subject or yacht part of their own
  // (SAIL_LESSON_PICTURES in src/data/sailing-visuals.ts): each shows and rings what it names.
  "lesson-sheet-control": ["twa=90&main=80&jib=55", "twa=90"],
  "lesson-vang": "twa=120&tws=14&camera=vang&highlight=vang",
  "lesson-outhaul": "twa=45&tws=8&camera=boom&highlight=outhaul",
  "lesson-telltales": "twa=45&tws=12&camera=jib&highlight=telltales",
  "lesson-reef": "twa=50&tws=22&reef=2&camera=sails",
  "lesson-mainsheet": "twa=70&tws=12&camera=mainsheet&highlight=mainsheet",
  "lesson-jib-lead": "twa=50&tws=12&camera=lead&highlight=jib-lead",
  "lesson-winch": "twa=50&tws=12&camera=winch&highlight=winch,clutch",
  "lesson-helm": "twa=55&tws=20&main=8&jib=10&camera=helm&highlight=wheel",
};
const FRAME = { width: 800, height: 600 };
// Tall enough that the boat's window (the screen minus the bar above and the wheels below) is the
// frame's height: the trainer fits the boat to that window, so the whole boat is in the frame.
const VIEWPORT = { width: 1000, height: 880 };

// Headless on the machine's GPU (ANGLE Metal on a Mac); GL=swiftshader falls back to the software renderer.
const browser = await chromium.launch({ args: process.env.GL === "swiftshader"
  ? ["--use-gl=angle", "--ignore-gpu-blocklist", "--enable-webgl", "--enable-unsafe-swiftshader"]
  : ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl"] });
// A third of a three-part picture is tall and narrow (211 x 480 when shipped). The trainer fits
// the boat to its window, so the page is as narrow as that shape: its phone layout gives a window
// of about 292 x 660, and the crop below takes all of it (a wider window cut the bow off).
const NARROW = { viewport: { width: 292, height: 932 }, aspect: 211 / 480 };
async function capture(file, query, narrow = false) {
  const page = await (await browser.newContext({ viewport: narrow ? NARROW.viewport : VIEWPORT, deviceScaleFactor: narrow ? 2 : 1 })).newPage();
  await page.addInitScript(() => {
    localStorage.setItem("regatta.controls.v1", JSON.stringify({ version: 1, mode: "wheels" }));
    localStorage.setItem("regatta_theme", "light");
    // A hidden page is not measured by the quality ladder, so a slow renderer keeps the full picture.
    Object.defineProperty(document, "visibilityState", { get: () => "hidden" });
  });
  const link = new URLSearchParams(query);
  if (!link.has("tws")) link.set("tws", "12");
  if (!link.has("tack")) link.set("tack", "s");
  await page.goto(`${BASE}/simulator-v3?embed=1&lang=en&${link}`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await page.locator("[data-scene-startup=ready]").first().waitFor({ timeout: 120_000 });
  await page.addStyleTag({ content: `[data-testid=scene-bar],[data-testid=trainer-readouts],[data-testid=trainer-caption],[data-testid=control-dock],[data-testid=trainer-wind-box],nextjs-portal{visibility:hidden!important}` });
  await page.waitForTimeout(6000);
  const win = await page.getByTestId("trainer-scene-window").boundingBox();
  const cx = win.x + win.width / 2, cy = win.y + win.height / 2;
  const frame = narrow ? { width: Math.round(Math.min(win.width, win.height * NARROW.aspect)), height: Math.round(Math.min(win.height, win.width / NARROW.aspect)) } : FRAME;
  await page.screenshot({ path: join(out, file), clip: { x: Math.round(cx - frame.width / 2), y: Math.max(0, Math.round(cy - frame.height / 2)), ...frame } });
  console.log(file, query, JSON.stringify((await page.getByTestId("trainer-readouts").first().textContent().catch(() => "")) ?? ""));
  await page.context().close();
}
for (const [id, spec] of Object.entries(SUBJECT_FRAMES)) {
  if (only && !only.includes(id)) continue;
  if (typeof spec === "string") await capture(`${id}.png`, spec);
  else for (const [i, part] of spec.entries()) await capture(`${id}.${"abc"[i]}.png`, part, spec.length === 3);
}
await browser.close();
