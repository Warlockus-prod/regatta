/**
 * Lesson -> trainer drill mapping for the "Try this in the simulator" CTA on
 * each bootcamp lesson detail.
 *
 * The six steering drills of the old native trainer now run in the Trainer
 * (the web page /simulator-v3 the app shows, src/features/simulator-v3/
 * runtime/scenario-presets.ts), so the app has one trainer instead of two
 * screens with the same name (audit 2026-11-28, finding 10). The ids are the
 * shared trainer catalog's (src/data/drills.ts); __tests__/lesson-drill-map.test.ts
 * checks that each one is a drill of that catalog the web Trainer runs, so a
 * dead id fails a test instead of opening a generic trainer.
 *
 * Not every lesson has a matching drill: there is no downwind or jibe drill
 * and no single-drill race, so `jibing`, `mini-race` and `simple-rules` have
 * no entry and render no CTA rather than a mislabelled one.
 */
export type LessonDrillId = 'noGo' | 'reach90' | 'gustTrim' | 'noGoRecovery' | 'twa45';

const LESSON_TO_DRILL: Record<string, LessonDrillId> = {
  'wind-direction': 'noGo', // where the wind is = finding the edge of the no-go zone
  'points-of-sail': 'reach90', // a beam reach is the canonical point of sail
  'how-sail-works': 'gustTrim', // trim = power: ease in the gust, sheet back in after
  tacking: 'noGoRecovery', // passing through / recovering from head-to-wind
  'vmg-beating': 'twa45', // best upwind VMG = holding the close-hauled angle
};

export function getDrillForLesson(lessonId: string): LessonDrillId | null {
  return Object.prototype.hasOwnProperty.call(LESSON_TO_DRILL, lessonId) ? LESSON_TO_DRILL[lessonId] : null;
}

/** The Trainer opened on that drill, with the lesson it came from. */
export function buildSimulatorDrillRoute(lessonId: string, drillId: LessonDrillId): string {
  return `/simulator-v3?drill=${encodeURIComponent(drillId)}&lesson=${encodeURIComponent(lessonId)}`;
}

/** Every lesson that has a drill, for the contract test. */
export const LESSON_DRILLS: Readonly<Record<string, LessonDrillId>> = LESSON_TO_DRILL;
