// Contract (audit 2026-11-28, finding 10): a lesson's "try it" link opens the
// Trainer on a drill the Trainer really runs. The ids come from the shared
// catalog the web Trainer reads (src/data/drills.ts, synced as drills.json);
// an id it does not run would open a generic trainer instead of the drill.
import { LESSON_DRILLS, buildSimulatorDrillRoute, getDrillForLesson } from "../src/bootcamp/lesson-drill-map";
import { trainerCatalog } from "../src/data";

it("links each lesson drill to a web Trainer drill of the shared catalog", () => {
  expect(Object.keys(LESSON_DRILLS).length).toBeGreaterThan(0);
  for (const [lesson, drill] of Object.entries(LESSON_DRILLS)) {
    const entry = trainerCatalog.find(item => item.id === drill);
    expect(entry?.kind).toBe("drill");
    expect(entry?.platforms).toContain("web");
    expect(buildSimulatorDrillRoute(lesson, drill)).toBe(`/simulator-v3?drill=${drill}&lesson=${lesson}`);
  }
  expect(getDrillForLesson("jibing")).toBeNull();
  expect(getDrillForLesson("toString")).toBeNull();
});
