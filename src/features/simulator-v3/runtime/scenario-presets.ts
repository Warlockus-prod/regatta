import type { Lang } from '@/lib/languages';
import { trainerCatalog } from '@/data/drills';
import { NO_GO_HALF_DEG } from '@/lib/sailing-physics/constants';
import { DEFAULT_UI, type UiState } from '../ui/shared';

// ---------------------------------------------------------------------------
// Scenario and drill catalogue for V3's product loop (PR-4).
//
// A SCENARIO is a named starting condition: wind + trim + course. Picking one
// reseeds the sim so the user can feel a specific situation without having to
// dial it in by hand. Purely a UiState template; no win/fail logic.
//
// A DRILL wraps a scenario with a goal: "keep trim above 85% for 10 seconds".
// The page evaluates the goal each tick and transitions to win/fail. Drills
// teach a single concept each; copy is short and language-specific.
//
// Ids and localized title/goal text come from the cross-platform trainer
// catalog (src/data/drills.ts, SIMULATORS.md roadmap #5). This module keeps
// what is web-runtime-specific: UiState templates, time limits and the
// evaluate() predicates. Both live as plain data so the UI (ModeBar,
// ScenarioPicker, DrillCard) is purely presentational.
// ---------------------------------------------------------------------------

export type TriLangText = {
  ru: string;
  en: string;
  pl: string;
  es?: string;
  fr?: string;
  de?: string;
  it?: string;
};

/**
 * Read a TriLangText for the active language with an EN fallback. Every UI
 * read site must go through this - indexing `t[lang]` directly renders an
 * empty node for any language whose string is missing (the ES/FR/DE/IT
 * blank-card bug).
 */
export function pickText(t: TriLangText, lang: Lang): string {
  return t[lang] ?? t.en;
}

/** Title + goal text for one catalog id. Throws on a missing id so a typo
 *  fails loudly at module load (and in vitest) instead of rendering blanks. */
function catalogText(id: string): { title: TriLangText; goal: TriLangText } {
  const entry = trainerCatalog.find((e) => e.id === id);
  if (!entry) {
    throw new Error(`[simulator-v3] src/data/drills.ts has no catalog entry "${id}"`);
  }
  return { title: entry.title, goal: entry.goal };
}

/** One number of a catalog entry's params (target angles, hold seconds). Throws
 *  on a missing one, so the goal text and the check can never disagree. */
function catalogParam(id: string, key: string): number {
  const value = trainerCatalog.find((e) => e.id === id)?.params?.[key];
  if (typeof value !== 'number') {
    throw new Error(`[simulator-v3] src/data/drills.ts entry "${id}" has no param "${key}"`);
  }
  return value;
}

/** Same lookup, shaped for ScenarioPreset (catalog `goal` = scenario summary). */
function scenarioText(id: string): { title: TriLangText; summary: TriLangText } {
  const { title, goal } = catalogText(id);
  return { title, summary: goal };
}

export interface ScenarioPreset {
  id: string;
  title: TriLangText;
  summary: TriLangText;
  ui: UiState;
}

export interface DrillEvalInput {
  /** Current trim score in [0, 100]. */
  trimScore: number;
  /** Signed heel in deg. Callers usually care about abs(). */
  heel: number;
  /** Slot health in [0, 1]. */
  slotHealth: number;
  /** Engine's stall flag for the main. */
  mainStalled: boolean;
  /** Engine's stall flag for the jib. */
  jibStalled: boolean;
  /** LIVE true wind angle in deg, 0-180: the boat's heading against the wind
   *  it feels now (a shift moves it), not the course the learner asked for. */
  twa: number;
  /** Boat speed through the water, knots. */
  boatSpeed: number;
}

/** "sails": trim drills. "helm": steering drills, the exercises of the old
 *  native trainer (audit 2026-11-28, finding 10). The picker groups by it. */
export type DrillGroup = 'sails' | 'helm';

export interface DrillDefinition {
  id: string;
  group: DrillGroup;
  title: TriLangText;
  goal: TriLangText;
  /** Scenario to reset to at drill start. */
  initialUi: UiState;
  /** How long the drill lasts overall (seconds). Fail if holdDuration not
   *  reached by then. */
  timeLimit: number;
  /** How long the evaluate(...) condition must be continuously true for a
   *  win. Drops back to 0 the moment the condition breaks. */
  holdDuration: number;
  evaluate: (sim: DrillEvalInput) => boolean;
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'beam-healthy',
    ...scenarioText('beam-healthy'),
    ui: { ...DEFAULT_UI },
  },
  {
    id: 'overpowered',
    ...scenarioText('overpowered'),
    ui: {
      ...DEFAULT_UI,
      windSpeed: 20,
      twa: 42,
      mainAngle: 18,
      jibAngle: 22,
      reefLevel: 0,
    },
  },
  {
    id: 'main-overtrim',
    ...scenarioText('main-overtrim'),
    ui: {
      ...DEFAULT_UI,
      mainAngle: 14,
    },
  },
  {
    id: 'bad-slot',
    ...scenarioText('bad-slot'),
    ui: {
      ...DEFAULT_UI,
      windSpeed: 14,
      twa: 60,
      jibAngle: 8,
      jibFurlPct: 100,
      mainAngle: 32,
    },
  },
];

export const DRILLS: DrillDefinition[] = [
  {
    id: 'hold-trim',
    group: 'sails',
    ...catalogText('hold-trim'),
    initialUi: {
      ...DEFAULT_UI,
      // Both sheets eased well past the solver's 36 / 43 deg (64% trim), so
      // the learner has to sheet in, not just sit. The former 40 / 40 read
      // 99% on the cruiser and passed by itself (package 13 stage D).
      mainAngle: 60,
      jibAngle: 60,
    },
    timeLimit: 40,
    holdDuration: 10,
    evaluate: (s) => s.trimScore >= 85,
  },
  {
    id: 'recover-stall',
    group: 'sails',
    ...catalogText('recover-stall'),
    initialUi: {
      ...DEFAULT_UI,
      mainAngle: 8,
      jibAngle: 14,
    },
    timeLimit: 30,
    holdDuration: 5,
    evaluate: (s) => !s.mainStalled && s.trimScore >= 70,
  },
  {
    id: 'reduce-heel',
    group: 'sails',
    ...catalogText('reduce-heel'),
    initialUi: {
      ...DEFAULT_UI,
      windSpeed: 20,
      twa: 50,
      mainAngle: 28,
      jibAngle: 30,
      reefLevel: 0,
    },
    timeLimit: 35,
    holdDuration: 5,
    evaluate: (s) => Math.abs(s.heel) < 20,
  },
  ...helmDrills(),
];

/**
 * The six steering drills of the old native trainer, now here so the app has
 * one trainer (audit 2026-11-28, finding 10). Each was calibrated on this
 * runtime (steering-drills.test.ts): sitting still fails, the action the goal
 * names passes inside the time limit. Angles and seconds are the catalog's
 * params, the same numbers the goal text prints.
 */
function helmDrills(): DrillDefinition[] {
  const p = catalogParam;
  const within = (twa: number, id: string) => twa >= p(id, 'twaMinDeg') && twa <= p(id, 'twaMaxDeg');
  const drill = (id: string, initialUi: UiState, evaluate: DrillDefinition['evaluate']): DrillDefinition => ({
    id,
    group: 'helm',
    ...catalogText(id),
    initialUi,
    timeLimit: p(id, 'timeLimitSec'),
    holdDuration: p(id, 'holdSec'),
    evaluate,
  });
  // Start sheets are the one solver's answer for the start course (trainerOptimum,
  // rounded): the drill begins trimmed for where the boat is, not where it goes.
  return [
    // From a beam reach, head up to the edge of the no-go zone. Only the angle
    // counts: the lesson is where the edge is, not the trim.
    drill('noGo', { ...DEFAULT_UI }, (s) => within(s.twa, 'noGo')),
    // From a beam reach, head up AND sheet in. Steering alone leaves the
    // eased sheets luffing and the potential falls under the mark.
    drill('twa45', { ...DEFAULT_UI }, (s) => within(s.twa, 'twa45') && s.trimScore >= p('twa45', 'trimTargetPct')),
    // From close-hauled sheets, bear away AND ease. Steering alone keeps the
    // sails stalled at about 65% of the beam-reach speed.
    drill('reach90', { ...DEFAULT_UI, twa: 45, mainAngle: 11, jibAngle: 16 },
      (s) => within(s.twa, 'reach90') && s.trimScore >= p('reach90', 'trimTargetPct')),
    // The wind swings: follow it with the helm to stay in the close-hauled window.
    drill('shiftReact', { ...DEFAULT_UI, twa: NO_GO_HALF_DEG + 4, windMode: 'shift', mainAngle: 9, jibAngle: 16 },
      (s) => within(s.twa, 'shiftReact')),
    // Gusts: ease the main to keep the heel down, sheet back in after. Fixed
    // sheets heel past the limit in the gust; a dumped main loses the potential.
    drill('gustTrim', { ...DEFAULT_UI, twa: 50, windSpeed: 14, windMode: 'gust', mainAngle: 15, jibAngle: 20 },
      (s) => Math.abs(s.heel) < p('gustTrim', 'maxHeelDeg') && s.trimScore >= p('gustTrim', 'trimTargetPct')),
    // Bow into the wind, the boat stops: bear away and build speed.
    drill('noGoRecovery', { ...DEFAULT_UI, twa: 0 }, (s) => s.boatSpeed >= p('noGoRecovery', 'speedTargetKn')),
  ];
}
