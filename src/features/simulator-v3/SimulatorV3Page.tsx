'use client';

import { FoundationReturn } from "@/components/FoundationReturn";
import { RaceReturn } from "@/components/RaceReturn";
import { TrainerSwitcher } from "@/components/product/TrainerSwitcher";
import { TRAINER_NAMES } from "@/lib/product/trainer-names";

import styles from "./SimulatorV3.module.css";
import { SavePractice } from "../sailing-lab/ui/SavePractice";
import { LessonReturn } from "../sailing-lab/ui/LessonReturn";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type SetStateAction } from 'react';
import { recordControlChange, recordDiagnostic } from "@/lib/diagnostics-controls";
import { initializeDiagnosticBridge } from "@/lib/diagnostics-bridge";
import { useI18n } from '@/lib/i18n';
import { RACE_UNITS } from '@/features/race-hud/units';
import { legacyPick } from '@/lib/languages';
import type { CameraView } from "../simulator-3d/camera";
import { getBoatParams } from '@/lib/sailing-physics';
import { useSimulatorV3 } from './hooks/use-simulator-v3';
import { useTrimStudy } from "./hooks/use-trim-study";
import { useTrimAssessment } from "./hooks/use-trim-assessment";
import { TrimAssessmentGoal, TrimAssessmentPanel } from "./ui/panels/TrimAssessmentPanel";
import { trimAssessmentAttempt, trimTasks, type TrimTask } from "../sailing-lab/lessons/trim-assessment";
import { assessmentCopy } from "../../data/sailing-lab/assessment-copy";
import { TrimStudyGoal, TrimStudyPanel } from "./ui/panels/TrimStudyPanel";
import { CheckpointPanel } from "./ui/panels/CheckpointPanel";
import { useTrainerCheckpoint } from "./hooks/use-trainer-checkpoint";
import { resolveBoatView, resolveTrainerDeepLink, readTrainerCameraFromSearch, readTrainerSetupFromSearch, resolveWindObservationEntry } from './runtime/deep-link';
import { uiToControls } from "./runtime/create-runtime-state";
import {
  type DrillDefinition,
  type ScenarioPreset,
} from './runtime/scenario-presets';
import { autoTrimStep, bestVmgTwa, trainerOptimum, trimDiffers } from './runtime/auto-trim';
import { AUTO_TRIM_PERIOD_S } from '@/lib/helm-trim';
import { advanceDrillAttempt, newDrillAttempt, showDrill, type DrillAttempt } from './runtime/drill-clock';
import { CommentaryLine } from './ui/CommentaryLine';
import { GlossaryFooter } from './ui/GlossaryFooter';
import { MetricsStrip } from './ui/MetricsStrip';
import { SceneOverlayLabels } from './ui/SceneOverlayLabels';
import { SceneRear } from './ui/SceneRear';
import { SceneSide } from './ui/SceneSide';
import { SceneTop } from './ui/SceneTop';
import { TrainerWindInstrument } from './ui/TrainerWindInstrument';
import { trainerWindCardMode } from './ui/trainer-wind';
import { DrillCard, type DrillResult } from './ui/panels/DrillCard';
import { ModeBar, type ModeKind } from './ui/panels/ModeBar';
import { ScenarioPicker } from './ui/panels/ScenarioPicker';
import { TourOverlay } from './ui/panels/TourOverlay';
import { HelmPod } from './ui/pods/HelmPod';
import { JibPod } from './ui/pods/JibPod';
import { MainPod } from './ui/pods/MainPod';
import { MainTrimPod, MainTrimTraveler, mainTrimWheelTarget } from "./ui/pods/MainTrimPod";
import { BoatViewPresets, ViewPod, pauseLabel, viewOptions } from './ui/pods/ViewPod';
import { WindPod } from './ui/pods/WindPod';
import {
  DEFAULT_UI,
  FREE_TRAINER_UI,
  type SimulationModel,
  type UiState,
} from './ui/shared';
import {
  ControlDock,
  ControlSettingsSheet,
  BarIconButton,
  DrawerGroup,
  DrawerItem,
  GearButton,
  SceneBar,
  SceneDrawer,
  SceneStage,
  TrainerWorkspace,
  ViewButton,
  WheelDeck,
  applyCourseDelta,
  helmMappingFor,
  trainerScreenClass,
  useControlLabels,
  useControlPrefs,
  RUDDER_DISPLAY_MAX_DEG,
  type DockTab,
  type HelmTarget,
} from '../trainer-controls';

/** Water behind the flat views of the trainer, in the theme's colours. */
const TRAINER_WATER = 'radial-gradient(ellipse at center 40%, var(--water-light) 0%, var(--water-dark) 80%)';

const TrainerBoat3D = dynamic(() => import("./ui/TrainerBoat3D"), { ssr: false });

// The scene drawings are computed from live physics. Node (server) and the
// browser round transcendental math differently in the 15th digit, so a
// server-rendered SVG never hydrates cleanly. Draw the scene on the client
// only; the box and its background still render on the server.
const noopSubscribe = () => () => {};
const useClientOnly = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

// ---------------------------------------------------------------------------
// URL-state shareable setups.
//
// `/simulator-v3?twa=42&tws=16&tack=s&reef=1&main=24&jib=28` opens the page
// with those values overriding DEFAULT_UI. Useful for "check out this setup"
// links; mirrors the share-link convention already used by i18n shortcuts.
// Invalid values are ignored silently; anything not in the whitelist is
// dropped. Lesson deep-links (?drill=<id> / ?scenario=<id>) are resolved
// separately by resolveTrainerDeepLink in runtime/deep-link.ts.
// ---------------------------------------------------------------------------


function buildShareUrl(ui: UiState): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://weektoregatta.com';
  const p = new URLSearchParams();
  p.set('twa', String(ui.twa));
  p.set('tws', String(ui.windSpeed));
  p.set('tack', ui.tack === 'port' ? 'p' : 's');
  p.set('reef', String(ui.reefLevel));
  p.set('main', String(Math.round(ui.mainAngle)));
  p.set('jib', String(Math.round(ui.jibAngle)));
  return `${origin}/simulator-v3?${p.toString()}`;
}

// ============================================================================
// SIMULATOR V3 - cockpit layout on the sailing-physics engine.
//
// See docs/design/simulator-v3/SPEC.md for the full design rationale and
// docs/design/simulator-v3/PIPELINE.md for the delivery pipeline.
//
// This file composes the V3 surface. Runtime state (boat, live/target
// controls, sim time) is owned by useSimulatorV3 which runs a fixed-step
// rAF loop. UI state (slider positions) is owned here via useState.
//
// See docs/design/simulator-v3/BEHAVIORAL_CONTRACTS.md for the testable
// behaviors this page must deliver.
// ============================================================================

export default function SimulatorV3Page({ initialSearch }: { initialSearch?: string } = {}) {
  useEffect(() => { initializeDiagnosticBridge(); }, []);
  const { lang, tp } = useI18n();
  const params = useMemo(() => getBoatParams(), []);
  // Start from the free 3D setup on both server and client so hydration matches;
  // URL params (share links) are applied in a mount effect below. Reading
  // window.location.search during render made the client's first render
  // differ from the SSR HTML on /simulator-v3?twa=... and threw React
  // hydration errors. The 1-frame settle after mount is acceptable.
  const [ui, setUiState] = useState<UiState>(FREE_TRAINER_UI);
  const uiRef = useRef(ui);
  uiRef.current = ui;
  // Package 13 stage D: the auto-trim. A sheet or twist the learner moves
  // switches it off; "assist" marks a change the solver made (auto-trim,
  // "Best", a course preset), which leaves it on.
  const [autoTrim, setAutoTrimState] = useState(false);
  const autoTrimRef = useRef(false);
  const setAutoTrim = useCallback((on: boolean) => {
    if (autoTrimRef.current === on) return;
    autoTrimRef.current = on; setAutoTrimState(on);
  }, []);
  const setUi = useCallback((action: SetStateAction<UiState>, source?: "assist") => {
    const previous = uiRef.current, next = typeof action === "function" ? action(previous) : action;
    uiRef.current = next; setUiState(action);
    if (source !== "assist" && autoTrimRef.current && (next.mainAngle !== previous.mainAngle || next.jibAngle !== previous.jibAngle
      || next.mainTwistPct !== previous.mainTwistPct || next.jibTwistPct !== previous.jibTwistPct || next.mainTrim)) setAutoTrim(false);
    for (const [key, control, divisor] of [["twa", "twa", 1], ["windSpeed", "wind-speed", 1], ["mainAngle", "main-angle", 1], ["jibAngle", "jib-angle", 1], ["mainTwistPct", "main-twist", 100], ["jibTwistPct", "jib-twist", 100]] as const) if (next[key] !== previous[key]) recordControlChange("trainer", control, next[key] / divisor, previous[key] / divisor);
    if (next.reefLevel !== previous.reefLevel || next.jibFurlPct !== previous.jibFurlPct) {
      const before = uiToControls(previous, params), after = uiToControls(next, params);
      if (next.reefLevel !== previous.reefLevel) recordControlChange("trainer", "reef", after.reef, before.reef);
      if (next.jibFurlPct !== previous.jibFurlPct) recordControlChange("trainer", "jib-furl", after.jibFurl, before.jibFurl);
    }
    if (next.tack !== previous.tack) recordControlChange("trainer", "tack", next.tack, previous.tack);
    if (next.windMode !== previous.windMode) recordControlChange("trainer", "wind-mode", next.windMode, previous.windMode);
    if (next.view !== previous.view) recordControlChange("trainer", "view", next.view, previous.view);
    if (next.showOptimal !== previous.showOptimal) recordControlChange("trainer", "show-optimal", next.showOptimal, previous.showOptimal);
    if (next.sailsRaised !== previous.sailsRaised) {
      recordControlChange("trainer", "main-hoisted", next.sailsRaised !== "jib", previous.sailsRaised !== "jib");
      recordControlChange("trainer", "jib-open", next.sailsRaised !== "main", previous.sailsRaised !== "main");
    }
    if (next.mainTrim) {
      if (next.mainTrim.workingLength !== previous.mainTrim?.workingLength) recordControlChange("trainer", "main-working-length", next.mainTrim.workingLength, previous.mainTrim?.workingLength);
      if (next.mainTrim.traveler !== previous.mainTrim?.traveler) recordControlChange("trainer", "traveler", next.mainTrim.traveler, previous.mainTrim?.traveler);
      if (next.mainTrim.outhaulEase !== previous.mainTrim?.outhaulEase) recordControlChange("trainer", "outhaul", next.mainTrim.outhaulEase ?? .5, previous.mainTrim?.outhaulEase ?? .5);
      if (next.mainTrim.vangSpan !== previous.mainTrim?.vangSpan && next.mainTrim.vangSpan !== undefined) recordControlChange("trainer", "vang-span", next.mainTrim.vangSpan, previous.mainTrim?.vangSpan);
    }
  }, [params, setAutoTrim]);
  const [boatView, setBoatView] = useState<CameraView>("sails");
  // A view opened by ?camera= (a lesson picture) stays even where the menu has no button for it.
  const [linkedView, setLinkedView] = useState(false);
  const selectBoatView = (view: CameraView) => { setBoatView(view); setLinkedView(false); recordControlChange("trainer", "camera", view, boatView); };
  const activeBoatView = resolveBoatView(boatView, Boolean(ui.mainTrim), linkedView);
  // ?embed=1 (sent by the iOS app's WebView) strips the in-page chrome
  // (tier switcher, Share, glossary footer) and locks the layout to 100dvh
  // with the controls scrolling internally, because the WKWebView disables
  // page scrolling. Same convention as /simulator and /simulator2.
  const [embed, setEmbed] = useState(false);
  const [shareState, setShareState] = useState<'idle' | 'copied'>('idle');
  // Tour visibility. forceTour > 0 triggers the overlay via effect inside
  // TourOverlay; increment to re-open.
  const [forceTour, setForceTour] = useState(0);
  // Which layout tree to mount. Previously BOTH desktop and mobile trees
  // stayed in the DOM (Tailwind hidden/lg:hidden) and re-rendered at 30 Hz,
  // doubling the SVG scene work - the main jank source on phones. Now we
  // render exactly one tree, picked with matchMedia at Tailwind's lg
  // breakpoint. Starts false (mobile tree) on the server and on the first
  // client render so hydration matches; measured after mount, same
  // convention as the `embed` flag below.
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const shareLinkLabel = tp('Ссылка на сетап:', 'Setup link:', 'Link do ustawień:', {
    es: 'Enlace del setup:',
    fr: 'Lien de ta config :',
    de: 'Setup-Link:',
    it: 'Link del setup:',
  });
  const onShare = async () => {
    const url = buildShareUrl(ui);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else if (typeof window !== 'undefined') {
        window.prompt(shareLinkLabel, url);
      }
      setShareState('copied');
      setTimeout(() => setShareState('idle'), 1800);
    } catch {
      // Clipboard can fail in insecure / locked-down contexts. Fall back
      // to a prompt so the user can still grab the URL.
      if (typeof window !== 'undefined') {
        window.prompt(shareLinkLabel, url);
      }
    }
  };
  const [paused, setPaused] = useState(false);
  // Shared trainer controls (docs/design/trainer-controls-concept.md): sliders
  // or wheels, course or rudder steering, favorites; one record for all trainers.
  const { prefs, update: updatePrefs } = useControlPrefs();
  const controlLabels = useControlLabels();
  const helmMapping = helmMappingFor(prefs, 'trainer');
  const [rudder, setRudderState] = useState(0);
  const requestedRudder = useRef(0);
  const setRudder = (value: number) => { const previous = requestedRudder.current; requestedRudder.current = value; setRudderState(value); recordControlChange("trainer", "rudder", value, previous); };
  const [desktopSettings, setDesktopSettings] = useState(false);
  const [viewsOpen, setViewsOpen] = useState(false);
  const onClient = useClientOnly();
  const { sim, reset, restore } = useSimulatorV3({ ui, tp, paused, rudder: helmMapping === 'rudder' ? rudder : null });
  // Rudder steering moves the boat itself; keep the course slider and the
  // share link in step with the real heading so nothing snaps back later.
  useEffect(() => {
    if (helmMapping !== 'rudder' || rudder === 0) return;
    const signed = ((sim.session.wind.baseDir - sim.session.boat.heading) % 360 + 540) % 360 - 180;
    const twa = Math.round(Math.abs(signed));
    const tack = signed >= 0 ? 'starboard' : 'port';
    if (twa !== uiRef.current.twa || tack !== uiRef.current.tack) setUiState((p) => ({ ...p, twa, tack }));
  }, [helmMapping, rudder, sim.session.ticks, sim.session.wind.baseDir, sim.session.boat.heading]);
  // The wheel turns the course in fractions of a degree; the UI keeps whole degrees.
  const exactCourse = useRef<{ twa: number; tack: UiState['tack'] } | null>(null);
  const onCourseDelta = (deg: number) => {
    const cur = uiRef.current;
    const base = exactCourse.current && Math.round(exactCourse.current.twa) === cur.twa && exactCourse.current.tack === cur.tack
      ? exactCourse.current
      : { twa: cur.twa, tack: cur.tack };
    const next = applyCourseDelta(base.twa, base.tack, deg);
    exactCourse.current = { twa: next.twa, tack: next.tack };
    const twa = Math.round(next.twa);
    if (twa !== cur.twa || next.tack !== cur.tack) {
      setUi((p) => ({ ...p, twa, tack: next.tack }));
    }
    return next.crossed;
  };
  const trimStudy = useTrimStudy(sim.session);
  const trimAssessment = useTrimAssessment(sim.session);

  // Mode machine (PR-4). Drives what sits above the metrics strip:
  // - free: the original sandbox (no overlay panel)
  // - drill: DrillCard with timer + hold-counter + win/fail
  // - scenario: ScenarioPicker - pick a starting condition, then sail
  const [mode, setMode] = useState<ModeKind>('free');
  const [activeDrill, setActiveDrill] = useState<DrillDefinition | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [drillElapsed, setDrillElapsed] = useState(0);
  const [drillHeldFor, setDrillHeldFor] = useState(0);
  const [drillResult, setDrillResult] = useState<DrillResult>('pending');

  // Drill evaluator reads the live sim via a ref so the interval useEffect
  // doesn't churn on every sim frame. Updated on every render.
  const simRef = useRef<SimulationModel>(sim);
  simRef.current = sim;

  // The attempt itself is the pure machine in runtime/drill-clock.ts: an
  // attempt the solver trimmed for the learner ends as "shown" and never passes.
  const drillAttemptRef = useRef<DrillAttempt>(newDrillAttempt());
  useEffect(() => {
    if (mode !== 'drill' || !activeDrill || drillResult !== 'pending') return;
    drillAttemptRef.current = newDrillAttempt(simRef.current.session.simTime);
    const tickMs = 100;
    const iv = setInterval(() => {
      const s = simRef.current;
      const elapsed = s.session.simTime;
      const ok = activeDrill.evaluate({
        trimScore: s.trimScore,
        heel: s.result.state.heel,
        slotHealth: s.result.diag.slotHealth,
        mainStalled: s.result.diag.mainStalled,
        jibStalled: s.result.diag.jibStalled,
        twa: s.absTwa,
        boatSpeed: s.result.state.boatSpeed,
      });
      const attempt = advanceDrillAttempt(drillAttemptRef.current, elapsed, ok, activeDrill);
      drillAttemptRef.current = attempt;
      setDrillElapsed(elapsed);
      setDrillHeldFor(attempt.heldFor);
      if (attempt.outcome !== 'pending') {
        setDrillResult(attempt.outcome);
        clearInterval(iv);
      }
    }, tickMs);
    return () => clearInterval(iv);
  }, [mode, activeDrill, drillResult]);

  // "Show me", "Best", a course preset or the auto-trim trimmed the boat for
  // the learner: a running or failed attempt ends as shown (no pass); only a
  // new attempt the learner sails can pass.
  const markAssisted = () => {
    if (mode !== 'drill' || !activeDrill) return;
    const shown = showDrill({ ...drillAttemptRef.current, outcome: drillResult });
    drillAttemptRef.current = shown;
    if (shown.outcome !== drillResult) {
      setDrillHeldFor(shown.heldFor);
      setDrillResult(shown.outcome);
    }
  };

  const startDrill = (def: DrillDefinition) => {
    trimAssessment.cancel();
    trimStudy.cancel();
    setPaused(false);
    setAutoTrim(false);
    setActiveDrill(def);
    setDrillElapsed(0);
    setDrillHeldFor(0);
    setDrillResult('pending');
    setUi(def.initialUi);
    reset(def.initialUi);
  };

  const restartDrill = () => {
    if (!activeDrill) return;
    startDrill(activeDrill);
  };

  const exitDrill = () => {
    setActiveDrill(null);
    setDrillResult('pending');
    setDrillElapsed(0);
    setDrillHeldFor(0);
  };

  const pickScenario = (s: ScenarioPreset) => {
    trimAssessment.cancel();
    trimStudy.cancel();
    setPaused(false);
    setActiveScenarioId(s.id);
    setAutoTrim(false);
    setUi(s.ui);
    reset(s.ui);
  };

  const handleModeChange = (next: ModeKind) => {
    setMode(next);
    if (next !== 'drill') exitDrill();
    if (next !== 'scenario') setActiveScenarioId(null);
  };

  // Apply URL params + embed flag after mount (see the useState comments
  // above). Declared below the mode handlers so lesson deep-links can reuse
  // startDrill/pickScenario - the exact activation path DrillCard and
  // ScenarioPicker use - instead of duplicating it.
  //
  // ?drill=<id> / ?scenario=<id> (bootcamp lessons, app deep-links, works
  // together with ?embed=1) switch the mode machine and activate the match;
  // a resolved deep-link carries its own full UiState, so plain share-state
  // numbers (?twa=...) only apply when no deep-link resolves. Unknown ids
  // are ignored silently. reset() reseeds the runtime so the target setup
  // opens already settled instead of easing there from the defaults.
  //
  // Runs once: `reset` is a stable useCallback keyed on boat params, and
  // startDrill/pickScenario close over stable setters only, so they are
  // intentionally left out of the deps (adding them would rerun the effect
  // every render and restart the drill).
  useEffect(() => {
    try {
      const search = new URLSearchParams(initialSearch ?? window.location.search);
      const deepLink = resolveTrainerDeepLink(search);
      if (deepLink?.kind === 'drill') {
        setMode('drill');
        startDrill(deepLink.drill);
      } else if (deepLink?.kind === 'scenario') {
        setMode('scenario');
        pickScenario(deepLink.scenario);
      } else if (search.get("assessment") === "twist" || search.get("assessment") === "depth") {
        startAssessment(search.get("assessment") as TrimTask);
      } else if (search.get("study") === "mainsheet") {
        startGuidedStudy();
      } else if (search.get("study") === "shape") {
        startRigStudy();
      } else {
        const observation = resolveWindObservationEntry(search);
        if (observation) selectBoatView(observation.boatView);
        const camera = readTrainerCameraFromSearch(initialSearch ?? window.location.search);
        if (camera) { setBoatView(camera); setLinkedView(true); }
        const fromUrl = readTrainerSetupFromSearch(initialSearch ?? window.location.search);
        if (fromUrl) {
          let next = { ...FREE_TRAINER_UI, ...fromUrl };
          // A link that names a course but not the sheets opens with the sails trimmed for that
          // course, as the course presets do (audit 2026-11-28: every course picture had the
          // beam-reach sheets of the default and looked the same).
          if (fromUrl.twa !== undefined && fromUrl.mainAngle === undefined && fromUrl.jibAngle === undefined) {
            next = { ...next, ...trainerOptimum(next, params).trim };
          }
          setUi(next);
          reset(next);
        }
      }
      setEmbed(search.get('embed') === '1');
    } catch {
      // Malformed URL or blocked APIs - keep defaults.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reset, initialSearch]);

  // Course presets, "Best VMG" and "Best" all read the one sheet solver
  // (runtime/auto-trim.ts): the auto-trim at rest on the course they set.
  const setPreset = (twa: number) => {
    const { trim } = trainerOptimum(uiRef.current, params, twa);
    setUi((prev) => ({ ...prev, twa, ...trim }), "assist");
    markAssisted();
  };
  const setBestVmg = () => setPreset(bestVmgTwa(uiRef.current));

  const applyOptimal = () => {
    const { trim } = trainerOptimum(uiRef.current, params);
    setUi((prev) => ({ ...prev, ...trim }), "assist");
    markAssisted();
  };
  const toggleAutoTrim = () => {
    const on = !autoTrimRef.current;
    setAutoTrim(on);
    if (on) markAssisted();
  };
  const showMe = () => { setAutoTrim(true); markAssisted(); };
  // The auto-trim: every AUTO_TRIM_PERIOD_S the crew solves the sheets on the
  // live boat and the controls move there; the runtime eases the sails at
  // winch speed, so the learner sees the sheets travel.
  useEffect(() => {
    if (!autoTrim || paused || ui.mainTrim) return;
    const step = () => {
      const current = uiRef.current;
      if (current.mainTrim) return;
      const trim = autoTrimStep(simRef.current.session.boat, current, params);
      if (trimDiffers(current, trim)) setUi((prev) => ({ ...prev, ...trim }), "assist");
    };
    step();
    const iv = setInterval(step, AUTO_TRIM_PERIOD_S * 1000);
    return () => clearInterval(iv);
  }, [autoTrim, paused, ui.mainTrim, params, setUi]);

  const resetAll = () => {
    trimAssessment.cancel();
    trimStudy.cancel();
    setPaused(false);
    setAutoTrim(false);
    setUi(FREE_TRAINER_UI);
    reset(FREE_TRAINER_UI);
    exitDrill();
    setActiveScenarioId(null);
  };
  const togglePause = () => { setPaused(value => !value); recordDiagnostic({ type: "trainer.lifecycle", surface: "trainer", outcome: "accepted", action: paused ? "resume" : "pause" }); };

  const startRigStudy = () => {
    trimAssessment.cancel();
    trimStudy.cancel();
    const study: UiState = { ...DEFAULT_UI, twa: 50, mainAngle: 15, jibAngle: 18,
      mainTrim: { workingLength: 9, traveler: 0 }, showOptimal: false, view: "rear" };
    setUi(study); reset(study); setPaused(false); exitDrill(); setActiveScenarioId(null); setMode("free");
  };
  const startGuidedStudy = () => { startRigStudy(); trimStudy.start(); };
  const startAssessment = (task: TrimTask) => {
    const spec = trimTasks[task];
    const setup: UiState = { ...DEFAULT_UI, twa: spec.twa, windSpeed: spec.windSpeed, tack: spec.tack, jibAngle: spec.jibAngle,
      mainTrim: { workingLength: spec.length, traveler: 0, outhaulEase: spec.outhaul }, showOptimal: false, view: "rear" };
    trimStudy.cancel(); setUi(setup); reset(setup); setPaused(false); exitDrill(); setActiveScenarioId(null); setMode("free");
    trimAssessment.start(task);
  };
  const studyPanel = <>{trimAssessment.assessment
    ? <TrimAssessmentPanel assessment={trimAssessment.assessment} lang={lang} record={trimAssessment.record} answer={trimAssessment.answer} restart={() => startAssessment(trimAssessment.assessment!.task)} close={trimAssessment.cancel} />
    : <TrimStudyPanel study={trimStudy.study} start={startGuidedStudy} cancel={trimStudy.cancel} record={trimStudy.record} answer={trimStudy.answer} tp={tp} />}
    {trimAssessment.assessment?.phase === "complete" && <SavePractice key={trimAssessment.assessment.task} id={trimAssessment.assessment.task} lang={lang}
      measure={at => trimAssessment.assessment ? trimAssessmentAttempt(trimAssessment.assessment, at) : null}
      onRepeat={() => startAssessment(trimAssessment.assessment!.task)} />}
    {trimStudy.study?.phase === "complete" && <SavePractice id="mainsheet" lang={lang} />}
  </>;
  const studyGoal = trimAssessment.assessment
    ? <TrimAssessmentGoal assessment={trimAssessment.assessment} lang={lang} />
    : trimStudy.study ? <TrimStudyGoal study={trimStudy.study} tp={tp} /> : null;
  const checkpoint = useTrainerCheckpoint({ session: sim.session, ui, study: trimStudy.study }, saved => {
    trimAssessment.cancel();
    setPaused(true);
    setUi(saved.ui);
    restore(saved.session, saved.ui);
    trimStudy.restore(saved.study);
    exitDrill(); setActiveScenarioId(null); setMode("free");
  });
  const checkpointPanel = <>
    {trimAssessment.assessment && <p className="text-sm text-[var(--text-secondary)]">{assessmentCopy.temporary[lang]}</p>}
    <CheckpointPanel checkpoint={checkpoint} canSave={mode === "free" && !trimAssessment.assessment} tp={tp} />
  </>;
  const openCheckpoint = () => {
    const panel = document.querySelector<HTMLDetailsElement>('[data-testid="trainer-checkpoint"]');
    if (!panel) return;
    // The session group may be collapsed on a phone. Reveal it before focus.
    let ancestor: HTMLElement | null = panel.parentElement;
    while (ancestor) {
      if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
      ancestor = ancestor.parentElement;
    }
    panel.open = true;
    panel.scrollIntoView({ block: "start" });
    panel.querySelector("summary")?.focus({ preventScroll: true });
  };

  const cameraPanel = <><ViewPod section="camera" paused={paused} togglePause={togglePause} ui={ui} setUi={setUi} tp={tp} applyOptimal={applyOptimal} resetAll={resetAll} setPreset={setPreset} setBestVmg={setBestVmg} autoTrim={autoTrim} toggleAutoTrim={toggleAutoTrim} />
    {ui.view === "3d" && <BoatViewPresets view={activeBoatView} onSelect={selectBoatView} mainTrim={Boolean(ui.mainTrim)} tp={tp} />}
  </>;
  const sessionPanel = <ViewPod section="session" paused={paused} togglePause={togglePause} ui={ui} setUi={setUi} tp={tp} applyOptimal={applyOptimal} resetAll={resetAll} setPreset={setPreset} setBestVmg={setBestVmg} autoTrim={autoTrim} toggleAutoTrim={toggleAutoTrim}>{checkpointPanel}</ViewPod>;
  const controlsLabel = tp("Управление парусами", "Sail controls", "Obsługa żagli", { es: "Controles de velas", fr: "Commandes des voiles", de: "Segelbedienung", it: "Comandi delle vele" });
  const conditionsLabel = tp("Условия: ветер и курс", "Conditions: wind and course", "Warunki: wiatr i kurs", { es: "Condiciones: viento y rumbo", fr: "Conditions : vent et cap", de: "Bedingungen: Wind und Kurs", it: "Condizioni: vento e rotta" });
  const sessionLabel = tp("Настройки и сохранение", "Settings and saving", "Ustawienia i zapis", { es: "Ajustes y guardado", fr: "Réglages et sauvegarde", de: "Einstellungen und Speichern", it: "Impostazioni e salvataggio" });
  const rigTitle = tp("Наблюдение: форма грота", "Observe: mainsail shape", "Obserwuj: kształt grota", { es: "Observa: forma de la mayor", fr: "Observer : forme de la grand-voile", de: "Beobachten: Großsegelform", it: "Osserva: forma della randa" });
  const modePanel = ui.mainTrim
    ? <p className={styles.groupTitle}>{trimAssessment.assessment ? assessmentCopy.title[lang] : rigTitle}</p>
    : <ModeBar active={mode} onChange={handleModeChange} tp={tp} />;

  // The race wind card over the scene (TestFlight 74): 3D with the bow-up
  // dial, the top view and the deck camera text only; the side and rear
  // drawings keep their own header in that corner.
  const windCardMode = trainerWindCardMode(ui.view, activeBoatView);
  const windCard = windCardMode ? <TrainerWindInstrument sim={sim} dial={windCardMode === "dial"} /> : null;
  const pointLabel = legacyPick(sim.pos, 'name', lang);
  const tackLabel =
    ui.tack === 'starboard'
      ? tp('правый галс', 'starboard tack', 'prawy hals', {
          es: 'amurado a estribor',
          fr: 'tribord amures',
          de: 'Steuerbordbug',
          it: 'mure a dritta',
        })
      : tp('левый галс', 'port tack', 'lewy hals', {
          es: 'amurado a babor',
          fr: 'bâbord amures',
          de: 'Backbordbug',
          it: 'mure a sinistra',
        });

  const helmTarget: HelmTarget = helmMapping === 'rudder'
    ? {
        mapping: 'rudder',
        value: `${Math.round(rudder * RUDDER_DISPLAY_MAX_DEG)}°`,
        unit: controlLabels.rudderShort,
        ariaNow: Math.round(rudder * RUDDER_DISPLAY_MAX_DEG),
        ariaMin: -RUDDER_DISPLAY_MAX_DEG,
        ariaMax: RUDDER_DISPLAY_MAX_DEG,
        rudder,
        setRudder,
      }
    : {
        mapping: 'course',
        value: `${ui.twa}°`,
        unit: controlLabels.courseToWind,
        ariaNow: ui.tack === 'starboard' ? ui.twa : -ui.twa,
        ariaMin: -180,
        ariaMax: 180,
        onCourseDelta,
      };
  const wheelDeck = (layout: 'bottom' | 'column') => {
    const deck = <WheelDeck
                  layout={layout}
                  prefs={prefs}
                  labels={controlLabels}
                  arrowKeysSteer
                  helm={helmTarget}
                  hideHint={Boolean(ui.mainTrim)}
                  main={ui.mainTrim ? mainTrimWheelTarget(ui.mainTrim, sim.session.mainTrim?.pose.yaw ?? sim.liveMainAngle,
                    workingLength => setUi(p => p.mainTrim ? { ...p, mainTrim: { ...p.mainTrim, workingLength } } : p), RACE_UNITS.metres[lang]) : {
                    ease: Math.min(1, Math.max(0, ui.mainAngle / params.mainMaxOff)),
                    angleDeg: ui.mainAngle,
                    setEase: (v) => setUi((p) => ({ ...p, mainAngle: Math.round(v * params.mainMaxOff * 10) / 10 })),
                  }}
                  jib={{
                    ease: Math.min(1, Math.max(0, (ui.jibAngle - params.jibMinOff) / (params.jibMaxOff - params.jibMinOff))),
                    angleDeg: ui.jibAngle,
                    setEase: (v) => setUi((p) => ({ ...p, jibAngle: Math.round((params.jibMinOff + v * (params.jibMaxOff - params.jibMinOff)) * 10) / 10 })),
                  }}
                />;
    return ui.mainTrim ? <div className="flex h-full min-h-0 flex-col overflow-y-auto" data-testid="rig-wheel-controls">
      {studyGoal && <div className="shrink-0 pb-2">{studyGoal}</div>}
      <div className="shrink-0" style={{ height: layout === "bottom" ? 236 : 320 }}>{deck}</div>
      <div className="shrink-0 pt-2"><MainTrimTraveler target={ui.mainTrim} tp={tp}
        onChange={traveler => setUi(p => p.mainTrim ? { ...p, mainTrim: { ...p.mainTrim, traveler } } : p)} /></div>
    </div> : deck;
  };
  const rudderCard = (
            <label className="block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3">
              <span className="flex justify-between text-sm text-[var(--text-secondary)]"><span>{controlLabels.rudder}</span><b className="font-mono text-[var(--accent-cyan)]">{Math.round(rudder * RUDDER_DISPLAY_MAX_DEG)}°</b></span>
              <input type="range" min={-1} max={1} step={0.05} value={rudder} onChange={(e) => setRudder(Number(e.target.value))} className="w-full" style={{ height: 44, accentColor: 'var(--accent-cyan)' }} />
            </label>
  );
  const podsMain = ui.mainTrim
    ? <MainTrimPod ui={ui} setUi={setUi} sim={sim} tp={tp} goal={studyGoal} studyActive={trimStudy.study !== null}>{studyPanel}</MainTrimPod>
    : <MainPod ui={ui} setUi={setUi} params={params} sim={sim} tp={tp} startRigStudy={startRigStudy} comfortable />;
  // Arriving from a lesson (rig study or an independent check), the task opens
  // first on a phone, the way the lesson promised it; free sailing keeps Favorites.
  const taskLabel = tp('Задание', 'Task', 'Zadanie', { es: 'Tarea', fr: 'Exercice', de: 'Aufgabe', it: 'Compito' });
  const taskTab: DockTab | undefined = ui.mainTrim
    ? { id: 'task', label: taskLabel, cards: [{ id: 'task', title: taskLabel, node: podsMain }] }
    : undefined;
  // On compact screens these auxiliary links live in More, leaving one
  // scene toolbar and the selected task/controls in the available height.
  const utilityToolbar = (
    <div
        className={isDesktop ? "sticky top-0 z-30 flex items-center justify-between gap-3 px-3 sm:px-5 py-2 border-b shrink-0" : styles.utilityLinks}
        style={{
          background: 'color-mix(in srgb, var(--bg-primary) 92%, transparent)',
          borderColor: 'rgba(0, 212, 255, 0.16)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <div className="hidden sm:flex items-center gap-2 min-w-0">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold tracking-wider uppercase shrink-0"
            style={{
              background: 'rgba(0, 212, 255, 0.16)',
              color: 'var(--accent-cyan)',
              border: '1px solid rgba(0, 212, 255, 0.35)',
            }}
          >
            {tp("Трим", "Trim", "Trym", { es: "Trimado", fr: "Réglage", de: "Trimm", it: "Regolazione" })}
          </span>
          <span className="hidden sm:inline text-xs text-[var(--text-muted)] truncate">
            {tp(
              'Ветер, паруса, ход',
              'Wind, sails, boat speed',
              'Wiatr, żagle, prędkość',
              {
                es: 'Viento, velas, velocidad',
                fr: 'Vent, voiles, vitesse',
                de: 'Wind, Segel, Fahrt',
                it: 'Vento, vele, velocità',
              },
            )}
          </span>
        </div>
        <div className={`flex items-center gap-1 min-w-0 ${isDesktop ? 'flex-wrap' : 'flex-nowrap overflow-x-auto'}`}>
          {isDesktop && <GearButton label={controlLabels.openSettings} onClick={() => setDesktopSettings(true)} />}
          {isDesktop && <button onClick={openCheckpoint} className="min-h-11 rounded-md border border-[var(--border-subtle)] px-3 text-sm text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-cyan)]">
            {tp("Сессия", "Session", "Sesja", { es: "Sesión", fr: "Session", de: "Sitzung", it: "Sessione" })}
          </button>}
          {isDesktop && <button
            onClick={() => setForceTour((n) => n + 1)}
            aria-label={tp('Показать обзор', 'Show tour', 'Pokaż przewodnik', {
              es: 'Mostrar la guía',
              fr: 'Afficher le guide',
              de: 'Tour anzeigen',
              it: 'Mostra il tour',
            })}
            className="min-w-11 min-h-11 rounded-md border text-[13px] font-bold transition flex items-center justify-center"
            style={{
              borderColor: 'rgba(0, 212, 255, 0.35)',
              background: 'rgba(0, 212, 255, 0.08)',
              color: 'var(--accent-cyan)',
            }}
          >
            ?
          </button>}
          {!embed && (
            <>
              {!ui.mainTrim && <button
                onClick={onShare}
                className="min-h-11 text-[13px] font-semibold px-3 py-1 rounded-md border transition"
                style={{
                  borderColor:
                    shareState === 'copied'
                      ? 'var(--success)'
                      : 'rgba(0, 212, 255, 0.35)',
                  color:
                    shareState === 'copied' ? 'var(--success)' : 'var(--accent-cyan)',
                  background:
                    shareState === 'copied'
                      ? 'rgba(82, 255, 142, 0.08)'
                      : 'rgba(0, 212, 255, 0.08)',
                }}
              >
                {shareState === 'copied'
                  ? tp('СКОПИРОВАНО', 'COPIED', 'SKOPIOWANO', {
                      es: 'COPIADO',
                      fr: 'COPIÉ',
                      de: 'KOPIERT',
                      it: 'COPIATO',
                    })
                  : tp('Поделиться', 'Share', 'Udostępnij', {
                      es: 'Compartir',
                      fr: 'Partager',
                      de: 'Teilen',
                      it: 'Condividi',
                    })}
              </button>}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Also bundled without the Next router for offline use. Hidden in native embeds. */}
              <a href="/learn/sails" className={styles.courseLink}>{tp("К урокам", "Lessons", "Do lekcji", { es: "Lecciones", fr: "Leçons", de: "Lektionen", it: "Lezioni" })}</a>
              {/* R-13, audit B2: the one switcher, also on the web; on a compact screen it sits in the More panel. */}
              <TrainerSwitcher current="trainer" lang={lang} className={isDesktop ? "w-[440px] max-w-full" : "w-full"} />
            </>
          )}
        </div>
      </div>
  );

  const dockTabs: DockTab[] = [
    {
      id: 'sails',
      label: controlLabels.tabs.sails,
      cards: [
        { id: 'main', title: tp('Грот: гика-шкот и риф', 'Main: mainsheet and reef', 'Grot: szot grota i ref', { es: 'Mayor: escota de mayor y rizo', fr: 'Grand-voile : écoute de grand-voile et ris', de: 'Groß: Großschot und Reff', it: 'Randa: scotta della randa e terzaroli' }), node: podsMain },
        { id: 'jib', title: tp('Стаксель: стаксель-шкот и раскрытие', 'Jib: jib sheet and furling', 'Fok: szot foka i rozwinięcie', { es: 'Foque: escota de foque y desenrollado', fr: 'Foc : écoute de foc et déroulement', de: 'Fock: Fockschot und Ausrollen', it: 'Fiocco: scotta del fiocco e svolgimento' }), node: <JibPod ui={ui} setUi={setUi} params={params} sim={sim} tp={tp} comfortable /> },
      ],
    },
    {
      id: 'helm',
      label: controlLabels.tabs.helm,
      cards: [
        ...(helmMapping === 'rudder' ? [{
          id: 'rudder',
          title: controlLabels.rudder,
          node: rudderCard,
        }] : []),
        { id: 'course', title: tp('Курс к ветру и галс', 'Angle to wind and tack', 'Kurs względem wiatru i hals', { es: 'Ángulo al viento y amura', fr: 'Angle au vent et amure', de: 'Kurs zum Wind und Bug', it: 'Angolo al vento e mure' }), node: <WindPod ui={ui} setUi={setUi} tp={tp} tackLabel={tackLabel} part="course" comfortable /> },
        { id: 'compass', title: tp('Компас', 'Compass', 'Kompas', { es: 'Brújula', fr: 'Compas', de: 'Kompass', it: 'Bussola' }), node: <HelmPod sim={sim} tp={tp} /> },
      ],
    },
    {
      id: 'wind',
      label: controlLabels.tabs.wind,
      cards: [
        { id: 'wind', title: tp('Ветер: сила и порывы', 'Wind: strength and gusts', 'Wiatr: siła i podmuchy', { es: 'Viento: fuerza y rachas', fr: 'Vent : force et rafales', de: 'Wind: Stärke und Böen', it: 'Vento: forza e raffiche' }), node: <WindPod ui={ui} setUi={setUi} tp={tp} tackLabel={tackLabel} part="wind" comfortable /> },
      ],
    },
    {
      id: 'more',
      label: controlLabels.tabs.more,
      cards: [
        ...(taskTab ? [] : [{
          id: 'tasks',
          title: tp('Упражнения и сценарии', 'Drills and scenarios', 'Ćwiczenia i scenariusze', { es: 'Ejercicios y escenarios', fr: 'Exercices et scénarios', de: 'Übungen und Szenarien', it: 'Esercizi e scenari' }),
          node: (
            <div className="space-y-2">
              {modePanel}
              {mode === 'drill' && <DrillCard active={activeDrill} elapsed={drillElapsed} heldFor={drillHeldFor} result={drillResult} lang={lang} tp={tp} onStart={startDrill} onRestart={restartDrill} onExit={exitDrill} onShowMe={showMe} />}
              {mode === 'scenario' && <ScenarioPicker activeId={activeScenarioId} onPick={pickScenario} lang={lang} tp={tp} />}
            </div>
          ),
        }]),
        { id: 'session', title: sessionLabel, node: sessionPanel },
        ...(!embed && !isDesktop ? [{ id: 'utilities', title: controlLabels.tabs.more, node: utilityToolbar }] : []),
        ...(!embed ? [{ id: 'glossary', title: tp('Термины', 'Terms', 'Terminy', { es: 'Términos', fr: 'Termes', de: 'Begriffe', it: 'Termini' }), node: <GlossaryFooter tp={tp} /> }] : []),
      ],
    },
  ];

  return (
    <div
      className={`page-enter flex flex-col ${
        !isDesktop
          ? trainerScreenClass(embed)
          : embed
          ? 'h-[100dvh] overflow-hidden'
          : 'min-h-[calc(100vh-var(--site-nav-h,56px))]'
      }`}
      style={{ background: 'var(--bg-primary)' }}
    >
      <h1 className="sr-only">{TRAINER_NAMES.trainer[lang]}</h1>
      <FoundationReturn bar initialSearch={initialSearch} />
      <RaceReturn bar initialSearch={initialSearch} />
      <LessonReturn lang={lang} initialSearch={initialSearch} />
      {/* Desktop keeps its utility toolbar. Compact screens keep the tour in
          SceneBar and the web-only Share/course/tier links in More. Embedded
          activities retain native navigation and do not duplicate those links. */}
      {isDesktop && utilityToolbar}

      {!embed && isDesktop && !ui.mainTrim && <p className="px-5 pt-3 pb-1 text-sm text-[var(--text-secondary)] max-w-[75ch]">
        {tp("Выбери курс к ветру, настрой два шкота и сравни скорость. Для задания открой «Упражнения», для объяснений нажми «?».", "Choose a wind angle, trim both sails and compare speed. Open Drills for a task or ? for a guide.", "Wybierz kurs względem wiatru, ustaw oba szoty i porównaj prędkość. Zadanie znajdziesz w \"Ćwiczeniach\", objaśnienia pod \"?\".", { es: "Elige un rumbo respecto al viento, ajusta las dos escotas y compara la velocidad. Para una tarea abre \"Ejercicios\"; para las explicaciones, pulsa \"?\".", fr: "Choisis une allure, règle les deux écoutes et compare la vitesse. Pour une tâche, ouvre \"Exercices\" ; pour les explications, appuie sur \"?\".", de: "Wähle einen Kurs zum Wind, trimme beide Schoten und vergleiche die Fahrt. Aufgaben findest du unter \"Übungen\", Erklärungen unter \"?\".", it: "Scegli l'andatura, regola le due scotte e confronta la velocità. Per un compito apri \"Esercizi\", per le spiegazioni premi \"?\"." })}
      </p>}

      {/* Desktop layout (>= 1024px), mounted ONLY when isDesktop. In embed
          mode the grid is clamped to the viewport and each side column
          scrolls internally. */}
      {isDesktop && (
      <div
        className={`grid grid-cols-[260px_minmax(0,1fr)_260px] gap-4 px-5 pt-4 flex-1 ${
          embed ? 'min-h-0 overflow-hidden' : ''
        }`}
      >
        <div className={`space-y-3 ${embed ? 'min-h-0 overflow-y-auto' : ''}`} data-trainer-settings-host>
          {modePanel}
          {mode === 'drill' && (
            <DrillCard
              active={activeDrill}
              elapsed={drillElapsed}
              heldFor={drillHeldFor}
              result={drillResult}
              lang={lang}
              tp={tp}
              onStart={startDrill}
              onRestart={restartDrill}
              onExit={exitDrill}
              onShowMe={showMe}
            />
          )}
          {mode === 'scenario' && (
            <ScenarioPicker
              activeId={activeScenarioId}
              onPick={pickScenario}
              lang={lang}
              tp={tp}
            />
          )}
          <h2 className={styles.groupTitle}>{conditionsLabel}</h2>
          <WindPod ui={ui} setUi={setUi} tp={tp} tackLabel={tackLabel} />
          {helmMapping === 'rudder' && rudderCard}
          <details>
            <summary className="cursor-pointer py-3 text-xs text-[var(--text-secondary)]">{tp("Курс и компас", "Heading and compass", "Kurs i kompas", { es: "Rumbo y brújula", fr: "Cap et compas", de: "Kurs und Kompass", it: "Rotta e bussola" })}</summary>
            <HelmPod sim={sim} tp={tp} />
          </details>
          <details className={styles.secondaryGroup}><summary>{sessionLabel}</summary>{sessionPanel}</details>
        </div>

        <div className="relative flex flex-col min-h-0 overflow-y-auto">
          {cameraPanel}
          <SceneOverlayLabels ui={ui} sim={sim} pointLabel={pointLabel} tackLabel={tackLabel} tp={tp} />
          <div
            data-testid="trainer-scene"
            data-session-tick={sim.session.ticks}
            data-session-heading={sim.session.boat.heading}
            className="relative shrink-0 rounded-2xl overflow-hidden border"
            style={{
              height: 'clamp(360px, 55dvh, 620px)',
              borderColor: 'rgba(0, 212, 255, 0.18)',
              background:
                'radial-gradient(ellipse at center 40%, var(--water-light) 0%, var(--water-dark) 80%)',
            }}
          >
            {!onClient ? null : ui.view === "3d" ? <TrainerBoat3D sim={sim} tp={tp} view={activeBoatView} /> : ui.view === 'top' ? (
              <SceneTop ui={ui} sim={sim} lang={lang} />
            ) : ui.view === 'side' ? (
              <SceneSide ui={ui} sim={sim} tp={tp} />
            ) : (
              <SceneRear ui={ui} sim={sim} tp={tp} />
            )}
            {onClient && windCard}
          </div>
          <MetricsStrip ui={ui} sim={sim} tp={tp} />
          <CommentaryLine text={sim.primaryFeedback} tone={sim.primaryFeedbackTone} />
        </div>

        <div className={`space-y-3 ${embed ? 'min-h-0 overflow-y-auto' : ''}`}>
          {prefs.mode === 'wheels' && (
            <div className="h-[380px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 pt-2 pb-1">
              {wheelDeck('column')}
            </div>
          )}
          <h2 className={styles.groupTitle}>{controlsLabel}</h2>
          {ui.mainTrim ? <MainTrimPod ui={ui} setUi={setUi} sim={sim} tp={tp} goal={studyGoal} studyActive={trimStudy.study !== null}>{studyPanel}</MainTrimPod> : <MainPod ui={ui} setUi={setUi} params={params} sim={sim} tp={tp} startRigStudy={startRigStudy} />}
          <JibPod ui={ui} setUi={setUi} params={params} sim={sim} tp={tp} />
        </div>
      </div>
      )}

      {/* Phone and tablet layout (< 1024px), mounted ONLY when !isDesktop
          (also the SSR/first-render tree until matchMedia is measured). The
          boat is pinned: the scene takes the spare height, the readouts sit
          under it, and every control lives in the dock below; only the dock
          panel scrolls (docs/design/trainer-controls-concept.md). */}
      {!isDesktop && (
        <TrainerWorkspace
          embed={embed}
          sceneBar={
            <SceneBar
              status={<><strong>{pointLabel}</strong> · {tackLabel}</>}
              actions={<>
                <ViewButton
                  label={controlLabels.view}
                  current={viewOptions(tp).find((o) => o.value === ui.view)?.label}
                  open={viewsOpen}
                  controls="trainer-views"
                  onToggle={() => setViewsOpen((v) => !v)}
                />
                <BarIconButton
                    label={tp('Показать обзор', 'Show tour', 'Pokaż przewodnik', { es: 'Mostrar la guía', fr: 'Afficher le guide', de: 'Tour anzeigen', it: 'Mostra il tour' })}
                    onClick={() => setForceTour((n) => n + 1)}
                  >?</BarIconButton>
              </>}
            />
          }
          scene={
            <div
              data-testid="trainer-scene"
              data-session-tick={sim.session.ticks}
              data-session-heading={sim.session.boat.heading}
              className="absolute inset-0"
              style={ui.view === "3d" ? undefined : { background: TRAINER_WATER }}
            >
              {/* Package 32 stage B: the picture is a stage, painted over the whole phone workspace under
                  the controls; the flat views put their water there and keep the drawing in the window. */}
              <SceneStage style={{ background: TRAINER_WATER }}>
                {onClient && ui.view === "3d" && <TrainerBoat3D sim={sim} tp={tp} view={activeBoatView} />}
              </SceneStage>
              {/* Flat drawings keep clear of the game screen's instrument card and of the coach's subtitle (--trainer-flat-*). */}
              {!onClient || ui.view === "3d" ? null : <div className="absolute inset-x-0" style={{ top: "var(--trainer-flat-top, 0px)", bottom: "var(--trainer-flat-bottom, 0px)" }}>{ui.view === 'top' ? (
                <SceneTop ui={ui} sim={sim} lang={lang} />
              ) : ui.view === 'side' ? (
                <SceneSide ui={ui} sim={sim} tp={tp} />
              ) : (
                <SceneRear ui={ui} sim={sim} tp={tp} />
              )}</div>}
              {onClient && windCard}
              <SceneDrawer
                id="trainer-views"
                open={viewsOpen}
                title={controlLabels.views}
                closeLabel={controlLabels.close}
                onClose={() => setViewsOpen(false)}
              >
                <DrawerGroup>
                  {viewOptions(tp).map((o) => (
                    <DrawerItem key={o.value} pressed={ui.view === o.value} onClick={() => { setUi((p) => ({ ...p, view: o.value })); setViewsOpen(false); }}>{o.label}</DrawerItem>
                  ))}
                </DrawerGroup>
                {ui.view === "3d" && <DrawerGroup>
                  <BoatViewPresets view={activeBoatView} mainTrim={Boolean(ui.mainTrim)} tp={tp}
                    onSelect={view => { selectBoatView(view); setViewsOpen(false); }} />
                </DrawerGroup>}
                <DrawerGroup>
                  <DrawerItem pressed={paused} onClick={togglePause}>{pauseLabel(tp, paused)}</DrawerItem>
                </DrawerGroup>
              </SceneDrawer>
            </div>
          }
          readouts={<MetricsStrip ui={ui} sim={sim} tp={tp} dense />}
          caption={<CommentaryLine text={sim.primaryFeedback} tone={sim.primaryFeedbackTone} dense />}
          dock={
            <ControlDock
              key={taskTab ? 'task' : 'free'}
              surface="trainer"
              layout="bottom"
              prefs={prefs}
              update={updatePrefs}
              hasSheets
              rudderAvailable
              defaultFavorites={['main', 'jib', 'course']}
              tabs={dockTabs}
              wheelDeck={wheelDeck('bottom')}
              leadTab={taskTab}
            />
          }
        />
      )}

      {!embed && isDesktop && <GlossaryFooter tp={tp} />}

      {desktopSettings && (
        <ControlSettingsSheet
          surface="trainer"
          prefs={prefs}
          update={updatePrefs}
          labels={controlLabels}
          hasSheets
          rudderAvailable
          favorites={[]}
          defaultFavorites={[]}
          onClose={() => setDesktopSettings(false)}
        />
      )}

      {forceTour > 0 && <TourOverlay
        key={forceTour}
        lang={lang}
        tp={tp}
        forceOpen
      />}
    </div>
  );
}
