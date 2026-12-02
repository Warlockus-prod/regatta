import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Guard of docs/design/UNIFIED-STANDARD.md (owner 2026-12-02: "the controls, the view, the
// water, the boat, the screen and the buttons are the same everywhere"). It reads the sources,
// not the screens: a new module that brings its own water, its own breakpoint or its own control
// shell fails here before anyone sees it. Every list below is a ratchet of known deviations
// (section 5 of the standard): a module that is brought in line must leave its list, and a list
// entry that no longer applies fails too, so the lists only ever shrink.

const ROOT = join(__dirname, "..", "..", "..");
const SOURCES = ["src/app", "src/features", "src/components"].flatMap((dir) =>
  (readdirSync(join(ROOT, dir), { recursive: true }) as string[])
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .map((file) => relative(ROOT, join(ROOT, dir, file)).split("\\").join("/")));
const text = new Map(SOURCES.map((file) => [file, readFileSync(join(ROOT, file), "utf8")]));
const filesWhere = (test: (source: string) => boolean) => SOURCES.filter((file) => test(text.get(file)!)).sort();

describe("one water and sky for every 3D scene (rule S-1)", () => {
  // Deviation D-1: the Manoeuvres harbour still paints the old ocean; Race3DView keeps the
  // retired race view (only its marks and labels are still imported).
  const OLD_OCEAN = ["src/features/manoeuvres/Harbour3D.tsx", "src/features/race-3d/Race3DView.tsx"];
  it("lets no new module import the retired ocean", () => {
    expect(filesWhere((s) => /from ["']@\/features\/simulator-3d\/ocean\/Ocean["']/.test(s))).toEqual(OLD_OCEAN);
  });
});

describe("one breakpoint for the game screen (rule L-1)", () => {
  // A module with the trainers' controls asks `useGameScreen()` / `GAME_SCREEN_QUERY`, not a
  // width of its own. Deviation D-4: the three trainers still keep their own queries.
  const OWN_WIDTH_QUERY = [
    "src/app/simulator/page.tsx",
    "src/features/simulator-3d/Simulator3D.tsx",
    "src/features/simulator-v3/SimulatorV3Page.tsx",
  ];
  it("reads the shared query in every module with a wheel deck", () => {
    const withDeck = filesWhere((s) => /<(WheelDeck|TrainerWorkspace)\b/.test(s));
    const own = withDeck.filter((file) => /matchMedia\([^)]*(?:min|max)-width/.test(text.get(file)!) || /_QUERY\s*=\s*["'`][^"'`]*(?:min|max)-width/.test(text.get(file)!));
    expect(own).toEqual(OWN_WIDTH_QUERY);
  });
});

describe("one shell for the controls (rules E-1 and C-1)", () => {
  // The wheels live in the trainers' workspace. Deviation D-6: the race and the multiplayer
  // race keep their own cockpit (the water layout of package 31) around the same wheel deck.
  const OWN_SHELL = ["src/app/game/RaceCockpit.tsx", "src/app/multiplayer/MultiplayerCockpit.tsx"];
  it("puts every wheel deck inside TrainerWorkspace", () => {
    expect(filesWhere((s) => /<WheelDeck\b/.test(s) && !/<TrainerWorkspace\b/.test(s))).toEqual(OWN_SHELL);
  });

  it("has one engine control: the shared lever", () => {
    // A throttle drawn as its own slider or wheel would be a second engine control.
    const ownLever = filesWhere((s) => /aria-label=\{[^}]*throttle[^}]*\}[^>]*role="slider"|role="slider"[^>]*aria-label=\{[^}]*throttle/i.test(s));
    expect(ownLever).toEqual([]);
    expect(filesWhere((s) => /<ThrottleLever\b/.test(s))).toEqual(["src/features/manoeuvres/ManoeuvresApp.tsx"]);
  });
});

describe("the app learns about a game screen from the page (rule E-3)", () => {
  it("reads the page's game-screen message in the app's web view", () => {
    const webView = readFileSync(join(ROOT, "mobile/src/simulator/SimWebView.tsx"), "utf8");
    expect(webView).toMatch(/parseGameScreenMessage\(/);
    expect(text.get("src/features/trainer-controls/SceneStage.tsx")).toMatch(/gameScreenMessage\(true\)/);
  });
});
