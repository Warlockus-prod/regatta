import { describe, expect, it } from 'vitest';
import { getBoatParams, twaFromCompass } from '@/lib/sailing-physics';
import { createRuntimeState, uiToControls } from './create-runtime-state';
import { stepRuntime } from './step-runtime';
import { trainerOptimum } from './auto-trim';
import { advanceDrillAttempt, newDrillAttempt, type DrillOutcome } from './drill-clock';
import { DRILLS, type DrillDefinition } from './scenario-presets';
import { DEFAULT_UI, type UiState } from '../ui/shared';
import { SAILING_STEP_SECONDS } from '../../sailing-lab/runtime/fixed-clock';
import { SHIFT_AMPLITUDE_DEG } from '../../sailing-lab/runtime/wind';
import { trainerCatalog } from '@/data/drills';

// ---------------------------------------------------------------------------
// Contract of the six steering drills (audit 2026-11-28, finding 10): on the
// real runtime, a learner who sits still FAILS each one, and a learner who
// does what the goal text says PASSES it inside the time limit. The attempt
// runs through the page's own drill clock, the potential is the page's
// formula (live speed over the solver's speed on the asked course).
// ---------------------------------------------------------------------------

const params = getBoatParams();
type Live = { twa: number; heel: number; boatSpeed: number; trimScore: number };
type Learner = (t: number, live: Live, ui: UiState) => Partial<UiState> | null;

const optimumSpeed = (ui: UiState) => Math.max(0.1, trainerOptimum(ui, params).result.state.boatSpeed);
const solverTrim = (ui: UiState) => trainerOptimum(ui, params).trim;

function attempt(drill: DrillDefinition, learner?: Learner): DrillOutcome {
  let ui = drill.initialUi;
  let rt = createRuntimeState({ ui, params });
  let best = optimumSpeed(ui);
  let state = newDrillAttempt(0);
  for (let i = 1; state.outcome === 'pending'; i++) {
    const live: Live = {
      twa: Math.abs(twaFromCompass(rt.boat.trueWindDir, rt.boat.heading)),
      heel: rt.boat.heel,
      boatSpeed: rt.boat.boatSpeed,
      trimScore: Math.min(100, Math.round((rt.boat.boatSpeed / best) * 100)),
    };
    const change = learner?.(rt.simTime, live, ui);
    if (change) {
      const course = change.twa !== undefined && change.twa !== ui.twa;
      ui = { ...ui, ...change };
      if (course) best = optimumSpeed(ui);
    }
    const signed = ui.tack === 'starboard' ? ui.twa : -ui.twa;
    const heading = ((rt.wind.baseDir - signed) % 360 + 360) % 360;
    rt = stepRuntime(rt, uiToControls(ui, params), heading, params, SAILING_STEP_SECONDS, ui.windMode);
    const ok = drill.evaluate({
      trimScore: live.trimScore, heel: live.heel, slotHealth: rt.lastDiag.slotHealth,
      mainStalled: rt.lastDiag.mainStalled, jibStalled: rt.lastDiag.jibStalled,
      twa: live.twa, boatSpeed: live.boatSpeed,
    });
    state = advanceDrillAttempt(state, rt.simTime, ok, drill);
    if (i > 30 * 400) throw new Error('drill never ended');
  }
  return state.outcome;
}

const drill = (id: string) => {
  const found = DRILLS.find((d) => d.id === id);
  if (!found) throw new Error(`no drill ${id}`);
  return found;
};
/** Turn to a course one second in, the way the course slider does. */
const steerTo = (twa: number, trim?: Partial<UiState>): Learner => (t) => (t > 1 ? { twa, ...trim } : null);

describe('steering drills (ported from the native trainer)', () => {
  it('all six are in the Trainer, grouped as helm drills, in the catalog for the web', () => {
    const helm = DRILLS.filter((d) => d.group === 'helm').map((d) => d.id);
    expect(helm).toEqual(['noGo', 'twa45', 'reach90', 'shiftReact', 'gustTrim', 'noGoRecovery']);
    for (const id of helm) expect(trainerCatalog.find((e) => e.id === id)?.platforms).toContain('web');
    expect(trainerCatalog.find((e) => e.id === 'shiftReact')?.params?.shiftDeg).toBe(SHIFT_AMPLITUDE_DEG);
    for (const d of DRILLS) expect(d.initialUi.view).toBe('top');
  });

  it('the edge of the no-go zone: sitting on the beam reach fails, heading up to it passes', () => {
    expect(attempt(drill('noGo'))).toBe('fail');
    expect(attempt(drill('noGo'), steerTo(42))).toBe('win');
    expect(attempt(drill('noGo'), steerTo(30))).toBe('fail');
  });

  it('hold close-hauled: heading up without sheeting in fails, with the sheets in it passes', () => {
    expect(attempt(drill('twa45'))).toBe('fail');
    expect(attempt(drill('twa45'), steerTo(44))).toBe('fail');
    expect(attempt(drill('twa45'), steerTo(44, solverTrim({ ...DEFAULT_UI, twa: 44 })))).toBe('win');
  });

  it('beam reach: bearing away with the sheets in fails, easing them too passes', () => {
    expect(attempt(drill('reach90'))).toBe('fail');
    expect(attempt(drill('reach90'), steerTo(90))).toBe('fail');
    expect(attempt(drill('reach90'), steerTo(90, solverTrim({ ...DEFAULT_UI, twa: 90 })))).toBe('win');
  });

  it('react to the shift: a fixed course fails, following the wind passes', () => {
    expect(attempt(drill('shiftReact'))).toBe('fail');
    // A whole degree at a time, at most twice a second: the course slider's step.
    let last = 0;
    const follow: Learner = (t, live, ui) => {
      if (t - last < 0.5) return null;
      last = t;
      return live.twa < 42 ? { twa: ui.twa + 1 } : live.twa > 46 ? { twa: ui.twa - 1 } : null;
    };
    expect(attempt(drill('shiftReact'), follow)).toBe('win');
  });

  it('gusts: fixed sheets heel past the limit, a dumped main is too slow, easing in the gust passes', () => {
    const start = drill('gustTrim').initialUi;
    expect(attempt(drill('gustTrim'))).toBe('fail');
    expect(attempt(drill('gustTrim'), (t) => (t > 1 ? { mainAngle: 70 } : null))).toBe('fail');
    const ease: Learner = (_t, live, ui) => ({
      mainAngle: Math.abs(live.heel) > 26 ? Math.min(80, ui.mainAngle + 0.5) : Math.max(start.mainAngle, ui.mainAngle - 0.3),
    });
    expect(attempt(drill('gustTrim'), ease)).toBe('win');
  });

  it('out of the no-go zone: staying head to wind fails, bearing away reaches 4 kn in time', () => {
    expect(attempt(drill('noGoRecovery'))).toBe('fail');
    expect(attempt(drill('noGoRecovery'), steerTo(90))).toBe('win');
    expect(attempt(drill('noGoRecovery'), steerTo(60))).toBe('win');
  });
});
