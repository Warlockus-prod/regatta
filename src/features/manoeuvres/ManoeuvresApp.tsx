'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { useI18n } from "@/lib/i18n";
import { isAppShell } from "@/lib/theme";
import { MANOEUVRES, MANOEUVRE_TRACKS, manoeuvreById, type ManoeuvreExercise } from "@/data/manoeuvres";
import { castOff, contactsOf, createRun, scoreRun, sheetEases, stepRun, stepSeconds, targetDistance, windAt, type RunInput, type RunResult, type RunState } from "./runner";
import {
  BarIconButton, ControlDock, ControlSettingsSheet, DrawerGroup, DrawerItem, GearButton, SceneBar, SceneDrawer, SceneStage, ThrottleLever, TrainerWorkspace, ViewButton, WheelDeck,
  trainerScreenClass, useControlLabels, useControlPrefs, useGameScreen, useReservedPanel, type DockTab, type HelmTarget, type SheetTarget,
} from "@/features/trainer-controls";
import { isUnlocked, nextExercise, readProgress, recordStars, type Stars } from "./progress";
import { drawScene, frameCamera, type Camera, type Palette } from "./scene";
import Schematic from "./Schematic";
import { copy, fill } from "./copy";
import styles from "./Manoeuvres.module.css";
import { RACE_UNITS, knotsText } from "@/features/race-hud/units";
import type { HarbourCameraMode } from "./scene3d";

// The harbour in 3D (three.js, the yacht model): loaded only when an attempt starts.
const Harbour3D = dynamic(() => import("./Harbour3D"), { ssr: false });

/**
 * WebGL in this browser or WebView, and whether it is drawn in software (no
 * GPU: SwiftShader, llvmpipe). Without WebGL the attempt shows the plan, as
 * before the 3D view; in software the 3D view drops its costly extras.
 */
function webGL(): { ok: boolean; software: boolean } {
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return { ok: false, software: false };
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { ok: true, software: /swiftshader|llvmpipe|software/i.test(renderer) };
  } catch { return { ok: false, software: false }; }
}

const IDS = MANOEUVRES.map(e => e.id);
const storage = () => { try { return typeof window === "undefined" ? null : window.localStorage; } catch { return null; } };
const starText = (n: number) => "★".repeat(n) + "☆".repeat(3 - n);
const fmt1 = (v: number) => (Math.round(v * 10) / 10).toFixed(1);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

type View = { kind: "list" } | { kind: "brief"; id: string } | { kind: "play"; id: string };
const LIST: View = { kind: "list" };
const INITIAL_INPUT: RunInput = { helm: 0, throttle: 0, sheets: "trim" };
/** The marina's water behind the scene while it loads (and behind the plan), the 3D sea's deep colour. */
const HARBOUR_WATER = "#0e4256";

// False on the server and while hydrating, true on the client afterwards: the
// local progress and the ?ex= deep link are read only then, so the server HTML
// and the first client render match (no hydration mismatch).
const noSubscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(noSubscribe, () => true, () => false);

/** A labelled range slider of the slider mode: rudder angle or a sheet's ease. */
function Range(props: { label: string; value: number; min: number; max: number; text: string; onChange: (v: number) => void; testId: string }) {
  const { label, value, min, max, text, onChange, testId } = props;
  return <label className={styles.range}><span>{label}<output>{text}</output></span>
    <input type="range" aria-label={label} min={min} max={max} step="1" value={value} data-testid={testId} onChange={e => onChange(Number(e.target.value))} /></label>;
}

export default function ManoeuvresApp({ initialSearch }: { initialSearch?: string }) {
  const { tl } = useI18n();
  const loaded = useHydrated();
  // Local progress as stored; a finished attempt replaces it with what it saved.
  const storedStars = useMemo<Stars>(() => loaded ? readProgress(storage(), IDS) : {}, [loaded]);
  const [savedStars, setStars] = useState<Stars | null>(null);
  const stars = savedStars ?? storedStars;
  // A deep link (?ex=<id>) opens that exercise's briefing when it is unlocked.
  const linked = useMemo<View | null>(() => {
    if (!loaded) return null;
    const search = initialSearch ?? window.location.search;
    const id = new URLSearchParams(search).get("ex");
    return id && manoeuvreById(id) && isUnlocked(MANOEUVRES, storedStars, id) ? { kind: "brief", id } : null;
  }, [loaded, initialSearch, storedStars]);
  // The view the learner chose, remembered with the search it was chosen under:
  // a new deep link wins over it, a search without a usable link keeps it.
  const [chosen, setChosen] = useState<{ search: string | undefined; view: View } | null>(null);
  const view = chosen && chosen.search === initialSearch ? chosen.view : linked ?? chosen?.view ?? LIST;

  const open = (kind: View["kind"], id?: string) => {
    setChosen({ search: initialSearch, view: kind === "list" || !id ? LIST : { kind, id } as View });
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  };

  // Package 32: in the app the native header already says "Manoeuvres"; the list repeated it as its own title.
  const inApp = loaded && (isAppShell() || new URLSearchParams(initialSearch ?? "").get("embed") === "1");
  if (view.kind === "list") return <ExerciseList stars={stars} loaded={loaded} inApp={inApp} onOpen={id => open("brief", id)} />;
  const exercise = manoeuvreById(view.id)!;
  if (view.kind === "brief") return <Briefing exercise={exercise} stars={stars[exercise.id] ?? 0} onBack={() => open("list")} onStart={() => open("play", exercise.id)} />;
  return <Play key={exercise.id} exercise={exercise} stars={stars} embed={inApp}
    onStars={setStars} onBack={() => open("list")} onNext={id => open("brief", id)} tl={tl} />;
}

function ExerciseList({ stars, loaded, inApp, onOpen }: { stars: Stars; loaded: boolean; inApp: boolean; onOpen: (id: string) => void }) {
  const { tl } = useI18n();
  return <div className={styles.page}>
    <header className={styles.header}>
      {!inApp && <h1 className={styles.title}>{tl(copy.title)}</h1>}
      <p className={styles.intro}>{tl(copy.intro)}</p>
    </header>
    {MANOEUVRE_TRACKS.map(track => <section key={track.id} className={styles.track}>
      <h2 className={styles.trackTitle}>{tl(track.title)}</h2>
      <ol className={styles.list}>
        {MANOEUVRES.filter(e => e.track === track.id).map((e, i) => {
          const unlocked = loaded && isUnlocked(MANOEUVRES, stars, e.id), got = stars[e.id] ?? 0;
          return <li key={e.id}>
            <button type="button" className={styles.row} disabled={!unlocked} onClick={() => onOpen(e.id)} data-testid={`exercise-${e.id}`}>
              <span className={styles.number} aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              {/* Package 32, stage C: the exercise's own diagram as the row's thumbnail. */}
              <Schematic exercise={e} label="" words={{ wind: "", start: "", target: "" }} compact />
              <span className={styles.rowText}>
                <strong>{tl(e.title)}</strong>
                <span className={styles.meta}>{tl(copy.difficulty[e.difficulty - 1])}, {fill(tl(copy.windKn), { n: e.wind.speed })}</span>
                {loaded && !unlocked && <span className={styles.meta}>{tl(copy.locked)}</span>}
              </span>
              <span className={styles.stars} aria-label={fill(tl(copy.stars), { n: got })}>{starText(got)}</span>
            </button>
          </li>;
        })}
      </ol>
    </section>)}
  </div>;
}

function criteriaLines(exercise: ManoeuvreExercise, tl: (t: typeof copy.title) => string): string[] {
  const g = exercise.target, c = exercise.criteria, out: string[] = [];
  if (g.type === "berth") out.push(fill(tl(copy.criteria.berth), { pos: g.posTol, deg: g.headingTol, v: g.maxSpeedKn, hold: g.hold }));
  if (g.type === "pickup") { out.push(fill(tl(copy.criteria.pickup), { reach: g.reach, v: g.maxSpeedKn })); if (g.neutral) out.push(tl(copy.criteria.neutral)); }
  if (g.type === "leave") out.push(tl(copy.criteria.leave));
  if (g.type === "turn") out.push(fill(tl(copy.criteria.turn), { deg: g.headingTol, v: g.maxSpeedKn, hold: g.hold }));
  if (g.type === "gates") out.push(tl(copy.criteria.gates));
  if (g.type === "station") out.push(fill(tl(copy.criteria.station), { s: g.seconds, r: g.radius }));
  if (g.type === "course") out.push(tl(copy.criteria.course));
  out.push(fill(tl(exercise.track === "sail" ? copy.criteria.starsSail : copy.criteria.stars), { limit: c.timeLimit, par: c.parTime, gentle: c.gentleKn }));
  return out;
}

function Briefing({ exercise, stars, onBack, onStart }: { exercise: ManoeuvreExercise; stars: number; onBack: () => void; onStart: () => void }) {
  const { tl } = useI18n();
  return <div className={styles.page}>
    <button type="button" className={styles.back} onClick={onBack}>{"← "}{tl(copy.back)}</button>
    <header className={styles.header}>
      <h1 className={styles.title}>{tl(exercise.title)}</h1>
      <p className={styles.meta}>{tl(copy.difficulty[exercise.difficulty - 1])}, {fill(tl(copy.windKn), { n: exercise.wind.speed })} <span aria-label={fill(tl(copy.stars), { n: stars })}>{starText(stars)}</span></p>
    </header>
    <div className={styles.briefGrid}>
      <Schematic exercise={exercise} label={tl(copy.schemeLabel)} words={{ wind: tl(copy.scheme.wind), start: tl(copy.scheme.start), target: tl(copy.scheme.target) }} />
      <div>
        <h2 className={styles.subTitle}>{tl(copy.goalLabel)}</h2>
        <p className={styles.text}>{tl(exercise.goal)}</p>
        <h2 className={styles.subTitle}>{tl(copy.howLabel)}</h2>
        <p className={styles.text}>{tl(exercise.explain)}</p>
        <h2 className={styles.subTitle}>{tl(copy.criteriaLabel)}</h2>
        <ul className={styles.criteria}>{criteriaLines(exercise, tl).map(line => <li key={line}>{line}</li>)}</ul>
        <p className={`${styles.meta} ${styles.keysHint}`}>{tl(exercise.track === "sail" ? copy.keysSail : copy.keys)}</p>
        <button type="button" className={styles.primary} onClick={onStart} data-testid="start">{tl(copy.start)}</button>
      </div>
    </div>
  </div>;
}

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement), v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    water: v("--bg-secondary", "#0f2035"), land: v("--border-subtle", "#3a4a60"), landEdge: v("--text-muted", "#7593a6"),
    boat: v("--border-subtle", "#3a4a60"), boatEdge: v("--text-muted", "#7593a6"), ours: v("--bg-card", "#152540"), oursEdge: v("--text-primary", "#e8f4f8"),
    target: v("--success", "#44ff88"), buoy: v("--cat-orange", "#ff8844"), danger: v("--danger", "#ff4444"), line: v("--hl-amber", "#ffce4d"),
    text: v("--text-primary", "#e8f4f8"), muted: v("--text-secondary", "#8ba7b8"),
  };
}

/** The HUD's goal cell title: the gate, the mark and its side on a course, the circle, or plain "to target". */
function targetLabel(exercise: ManoeuvreExercise, hud: Hud, tl: (t: typeof copy.title) => string): string {
  const g = exercise.target;
  if (g.type === "gates") return tl(copy.hud.gate);
  if (g.type === "station") return tl(copy.hud.inCircle);
  if (g.type === "course") {
    const leg = g.legs[Math.min(hud.leg, g.legs.length - 1)];
    return tl(leg.kind === "gate" ? copy.hud.gate : leg.side === "port" ? copy.hud.markPort : copy.hud.markStarboard);
  }
  return tl(copy.hud.target);
}

interface Hud { eases: { main: number; jib: number } | null; speedKn: number; astern: boolean; throttle: number; distance: { value: number; unit: "m" | "deg" }; t: number; touches: number; wind: number; gate: number; station: number; leg: number; hasLine: boolean; rudder: number; status: RunState["status"]; x: number; y: number; heading: number }
const hudOf = (exercise: ManoeuvreExercise, run: RunState, input: RunInput): Hud => ({
  eases: sheetEases(run), speedKn: run.speedKn, throttle: input.throttle,
  // "Astern" only for real sternway, not for a boat drifting sideways.
  astern: !!run.harbour && run.harbour.u < -0.05 && Math.abs(run.harbour.u) >= Math.abs(run.harbour.v), distance: targetDistance(exercise, run), t: run.t, touches: contactsOf(run).length,
  wind: windAt(exercise, run.t).speed, gate: run.progress.gate, station: run.progress.station, leg: run.progress.leg, hasLine: (run.harbour?.lines.length ?? 0) > 0,
  rudder: input.helm, status: run.status, x: run.pose.x, y: run.pose.y, heading: run.pose.heading,
});

function Play({ exercise, stars, embed, onStars, onBack, onNext, tl }: {
  exercise: ManoeuvreExercise; stars: Stars; embed: boolean; onStars: (s: Stars) => void; onBack: () => void; onNext: (id: string) => void; tl: (t: typeof copy.title) => string;
}) {
  const { lang } = useI18n();
  const sail = exercise.track === "sail";
  // Phone and tablet: the game screen of the trainers; a wide screen keeps the scene with the side column.
  const gameScreen = useGameScreen();
  const [viewsOpen, setViewsOpen] = useState(false);
  const leverDetents = useMemo(() => copy.throttle.map(d => ({ value: d.value, label: tl(d.label) })), [tl]);
  // The draw loop reads the language through a ref so a language switch does not restart the attempt.
  const langRef = useRef(lang);
  useEffect(() => { langRef.current = lang; }, [lang]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runRef = useRef<RunState>(createRun(exercise));
  const inputRef = useRef<RunInput>(INITIAL_INPUT);
  const steerRef = useRef<-1 | 0 | 1>(0);
  const cameraRef = useRef<Camera | null>(null);
  // The first HUD shows a fresh attempt, the same state the loop starts from.
  const [hud, setHud] = useState<Hud>(() => hudOf(exercise, createRun(exercise), INITIAL_INPUT));
  const [throttle, setThrottle] = useState(0);
  const [sheets, setSheets] = useState<RunInput["sheets"]>("trim");
  // The trainer's controls (owner, 2026-12-02): the same wheels or sliders, settings and gear.
  const { prefs: controlPrefs, update: updateControls } = useControlPrefs();
  const controlLabels = useControlLabels();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [viewKey, setViewKey] = useState(0);
  const [viewTurned, setViewTurned] = useState(false);
  const [manualEases, setManualEases] = useState<{ main: number; jib: number } | null>(null);
  const onViewChange = useCallback(() => setViewTurned(true), []);
  const [hint, setHint] = useState(false);
  const hintRef = useRef(false);
  const [result, setResult] = useState<{ score: RunResult; saved: boolean; stars: Stars } | null>(null);
  const [attempt, setAttempt] = useState(0);
  // The 3D harbour unless this device has no WebGL or the scene failed: then the plan view.
  const [gl] = useState(() => typeof document === "undefined" ? { ok: true, software: false } : webGL());
  const [plan2d, setPlan2d] = useState(!gl.ok);
  const [cameraMode, setCameraMode] = useState<HarbourCameraMode>("harbour");
  // Stable for the 3D view, which is memoised: the HUD re-renders the page ten times a second.
  const windText = useCallback((knots: number) => knotsText(lang, knots), [lang]);
  const labels3d = useMemo(() => ({ loading: tl(copy.scene3d.loading), scene: tl(copy.scene3dLabel), error: tl(copy.scene3d.error),
    retry: tl(copy.scene3d.retry), wind: tl(copy.hud.wind) }), [tl]);
  const fallBack = useCallback(() => setPlan2d(true), []);
  const starsRef = useRef(stars);
  // The loop reads the latest stars and plan switch through refs, updated after each commit.
  useLayoutEffect(() => { starsRef.current = stars; hintRef.current = hint; }, [stars, hint]);

  // A new attempt starts with the lever in neutral, sheets trimmed and no result;
  // the loop effect below restarts the run itself when `attempt` changes.
  const restart = () => { setThrottle(0); setSheets("trim"); setManualEases(null); setResult(null); setAttempt(a => a + 1); };
  const setHelm = useCallback((value: number) => { inputRef.current = { ...inputRef.current, helm: Math.max(-1, Math.min(1, value)) }; }, []);
  // A sheet touched on the wheels or sliders takes the sails out of auto trim, from where they stand now.
  const setSheetEase = useCallback((which: "main" | "jib", value: number) => {
    const cur = inputRef.current, now = sheetEases(runRef.current) ?? { main: 0.45, jib: 0.5 };
    const manual = cur.sheets === "manual" ? { main: cur.mainEase ?? now.main, jib: cur.jibEase ?? now.jib } : now;
    const next = { ...manual, [which]: Math.max(0, Math.min(1, value)) };
    inputRef.current = { ...cur, sheets: "manual", mainEase: next.main, jibEase: next.jib };
    setSheets("manual");
    setManualEases(next);
  }, []);
  const setLever = useCallback((value: number) => { inputRef.current = { ...inputRef.current, throttle: value }; setThrottle(value); }, []);
  const setSheet = useCallback((value: "trim" | "ease") => { inputRef.current = { ...inputRef.current, sheets: value }; setSheets(value); setManualEases(null); }, []);

  // Simulation loop: fixed physics steps on real time, drawing every frame.
  useEffect(() => {
    runRef.current = createRun(exercise);
    inputRef.current = { ...INITIAL_INPUT };
    cameraRef.current = null;
    // Only the plan view draws here; the 3D view reads the same refs in its own frame loop.
    const canvasOf = () => canvasRef.current, ctxOf = () => canvasOf()?.getContext("2d") ?? null;
    let palette: Palette | null = null, paletteAt = 0, raf = 0, last = performance.now(), acc = 0, hudAt = 0, finished = false;
    const dt = stepSeconds(exercise);
    const frame = (now: number) => {
      const elapsed = Math.min(0.1, (now - last) / 1000);
      last = now;
      const steer = steerRef.current;
      if (steer) inputRef.current = { ...inputRef.current, helm: Math.max(-1, Math.min(1, inputRef.current.helm + steer * 1.5 * elapsed)) };
      acc += elapsed;
      let run = runRef.current;
      while (acc >= dt) { run = stepRun(exercise, run, inputRef.current); acc -= dt; }
      runRef.current = run;
      const canvas = canvasOf(), ctx = ctxOf();
      if (canvas && ctx) {
        if (!palette || now - paletteAt > 1000) { palette = readPalette(); paletteAt = now; }
        const rect = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const goal = frameCamera(exercise, run, w / h), cam = cameraRef.current;
        // The camera eases towards its framing so the view does not jump.
        const k = cam ? Math.min(1, elapsed * 2) : 1;
        cameraRef.current = cam ? { cx: cam.cx + (goal.cx - cam.cx) * k, cy: cam.cy + (goal.cy - cam.cy) * k, span: cam.span + (goal.span - cam.span) * k } : goal;
        drawScene(ctx, w, h, exercise, run, cameraRef.current, palette!, { plan: hintRef.current, windLabel: knotsText(langRef.current, windAt(exercise, run.t).speed), scaleLabel: `10 ${RACE_UNITS.metres[langRef.current]}` });
      }
      if (now - hudAt > 100 || run.status !== "running") { hudAt = now; setHud(hudOf(exercise, run, inputRef.current)); }
      if (run.status !== "running" && !finished) {
        finished = true;
        const score = scoreRun(exercise, run);
        const next = recordStars(storage(), starsRef.current, exercise.id, score.stars);
        if (next) onStars(next);
        setResult({ score, saved: next !== null, stars: next ?? starsRef.current });
      }
      if (!finished) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [exercise, attempt, onStars]);

  // Keyboard: arrows steer and move the lever, space centres the rudder.
  useEffect(() => {
    const detents = copy.throttle.map(d => d.value);
    const down = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft" || e.key === "a") { steerRef.current = -1; e.preventDefault(); }
      else if (e.key === "ArrowRight" || e.key === "d") { steerRef.current = 1; e.preventDefault(); }
      else if (e.key === " " && !(e.target instanceof HTMLButtonElement)) { inputRef.current = { ...inputRef.current, helm: 0 }; e.preventDefault(); }
      else if ((e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === "w" || e.key === "s") && !e.repeat) {
        e.preventDefault();
        if (sail) { setSheet(e.key === "ArrowUp" || e.key === "w" ? "trim" : "ease"); return; }
        const i = detents.indexOf(inputRef.current.throttle), up = e.key === "ArrowUp" || e.key === "w";
        setLever(detents[Math.max(0, Math.min(detents.length - 1, (i < 0 ? 2 : i) + (up ? -1 : 1)))]);
      }
    };
    const up = (e: KeyboardEvent) => {
      if ((e.key === "ArrowLeft" || e.key === "a") && steerRef.current === -1) steerRef.current = 0;
      if ((e.key === "ArrowRight" || e.key === "d") && steerRef.current === 1) steerRef.current = 0;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [sail, setLever, setSheet]);

  const holdSteer = (dir: -1 | 1) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture?.(e.pointerId); steerRef.current = dir; },
    onPointerUp: () => { steerRef.current = 0; }, onPointerCancel: () => { steerRef.current = 0; }, onLostPointerCapture: () => { steerRef.current = 0; },
    // Keyboard or switch activation: one step of wheel per press.
    onClick: (e: ReactMouseEvent) => { if (e.detail === 0) inputRef.current = { ...inputRef.current, helm: Math.max(-1, Math.min(1, inputRef.current.helm + dir * 0.25)) }; },
    onContextMenu: (e: ReactMouseEvent) => e.preventDefault(),
  });

  const leverPick = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.type === "pointermove" && e.buttons === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const i = Math.max(0, Math.min(copy.throttle.length - 1, Math.floor((e.clientY - rect.top) / rect.height * copy.throttle.length)));
    setLever(copy.throttle[i].value);
  };

  const rudderDeg = Math.round(hud.rudder * 35);
  const rudderSide = rudderDeg ? ` ${tl(rudderDeg < 0 ? copy.steer.left : copy.steer.right)}` : "";
  const helmTarget: HelmTarget = {
    mapping: "rudder", value: `${Math.abs(rudderDeg)}°`, unit: rudderDeg ? tl(rudderDeg < 0 ? copy.steer.left : copy.steer.right) : controlLabels.rudderShort,
    ariaNow: rudderDeg, ariaMin: -35, ariaMax: 35, rudder: hud.rudder, setRudder: setHelm,
  };
  const eases = sheets === "manual" && manualEases ? manualEases : hud.eases;
  const sheetTarget = (which: "main" | "jib"): SheetTarget => ({ ease: eases?.[which] ?? 0, setEase: (v) => setSheetEase(which, v) });
  const next = nextExercise(MANOEUVRES, exercise.id);
  const nextOpen = next && result && isUnlocked(MANOEUVRES, result.stars, next.id);
  const throttleName = tl(copy.throttle.find(d => d.value === throttle)?.label ?? copy.throttle[2].label);
  const distance = hud.distance.unit === "deg" ? `${Math.round(hud.distance.value)}°` : `${fmt1(hud.distance.value)} ${RACE_UNITS.metres[lang]}`;

  // One description of the scene for both layouts: the e2e and the app read its data attributes.
  const sceneData = { "data-testid": "scene", "data-status": hud.status, "data-speed": hud.speedKn.toFixed(3), "data-target": hud.distance.value.toFixed(3),
    "data-x": hud.x.toFixed(2), "data-y": hud.y.toFixed(2), "data-heading": hud.heading.toFixed(1), "data-helm": hud.rudder.toFixed(2) };
  const harbour = <Harbour3D exercise={exercise} runRef={runRef} inputRef={inputRef} plan={hint && !result} mode={cameraMode} lite={gl.software}
    windText={windText} labels={labels3d} onFail={fallBack} viewKey={viewKey} onViewChange={onViewChange} />;
  const planCanvas = <canvas ref={canvasRef} className={styles.canvas} role="img" aria-label={tl(copy.sceneLabel)} />;
  const targetText = exercise.target.type === "gates" ? `${Math.min(hud.gate + 1, exercise.target.gates.length)}/${exercise.target.gates.length}, ${distance}`
    : exercise.target.type === "course" ? `${Math.min(hud.leg + 1, exercise.target.legs.length)}/${exercise.target.legs.length}, ${distance}`
      : exercise.target.type === "station" ? `${Math.floor(hud.station)}/${exercise.target.seconds} s` : distance;
  const sheetsText = tl(sheets === "trim" ? copy.controls.autoTrim : sheets === "ease" ? copy.sheets.ease : copy.controls.manual);
  const hudCells = <>
    <div><dt>{tl(copy.hud.speed)}</dt><dd data-testid="hud-speed">{knotsText(lang, Math.abs(hud.speedKn))}{hud.astern ? ` ${tl(copy.hud.astern)}` : ""}</dd></div>
    <div><dt>{sail ? tl(copy.hud.sheets) : tl(copy.hud.throttle)}</dt><dd>{sail ? sheetsText : throttleName}</dd></div>
    <div><dt>{targetLabel(exercise, hud, tl)}</dt><dd data-testid="hud-target">{targetText}</dd></div>
    <div><dt>{tl(copy.hud.time)}</dt><dd>{clock(hud.t)} / {clock(exercise.criteria.timeLimit)}</dd></div>
    <div><dt>{tl(copy.hud.touches)}</dt><dd>{hud.touches}</dd></div>
  </>;
  // The engine's lever beside the helm wheel: the shared control (trainer-controls/ThrottleLever).
  const throttleLever = <ThrottleLever detents={leverDetents} value={throttle} onChange={setLever} label={tl(copy.hud.throttle)} />;
  const wheelDeck = <WheelDeck layout="bottom" helm={helmTarget} main={sail ? sheetTarget("main") : null} jib={sail ? sheetTarget("jib") : null}
    aside={sail ? undefined : throttleLever} prefs={controlPrefs} labels={controlLabels} hideHint sheetKeysEnabled={false} />;
  // Slider mode: one helm (hold an arrow to turn the wheel; the rudder angle sits under them and a tap
  // on it puts the rudder amidships, audit 2026-11-28, finding 11) and the rudder slider.
  const helmSliders = <div className={styles.steer}>
    <div className={styles.steerRow}>
      <button type="button" className={`${styles.control} ${styles.port}`} aria-label={tl(copy.steer.port)} data-testid="helm-port" {...holdSteer(-1)}>◀</button>
      <button type="button" className={`${styles.control} ${styles.helm}`} onClick={() => setHelm(0)} data-testid="helm-centre"
        aria-label={`${tl(copy.steer.rudder)} ${Math.abs(rudderDeg)}°${rudderSide}. ${tl(copy.steer.centre)}`}>
        <span className={styles.helmAngle}>{Math.abs(rudderDeg)}°{rudderSide}</span>
        <span className={styles.rudderBar} aria-hidden="true"><span style={{ left: `${50 + hud.rudder * 50}%` }} /></span>
        <span className={styles.helmTap}>{tl(copy.steer.centre)}</span>
      </button>
      <button type="button" className={`${styles.control} ${styles.starboard}`} aria-label={tl(copy.steer.starboard)} data-testid="helm-starboard" {...holdSteer(1)}>▶</button>
    </div>
    <Range label={controlLabels.rudder} value={rudderDeg} min={-35} max={35} text={`${Math.abs(rudderDeg)}°${rudderSide}`} onChange={v => setHelm(v / 35)} testId="rudder-slider" />
  </div>;
  const sheetSliders = sail && eases ? <>
    <Range label={controlLabels.mainsheet} value={Math.round(eases.main * 100)} min={0} max={100} text={`${Math.round(eases.main * 100)}%`} onChange={v => setSheetEase("main", v / 100)} testId="main-slider" />
    <Range label={controlLabels.jibsheet} value={Math.round(eases.jib * 100)} min={0} max={100} text={`${Math.round(eases.jib * 100)}%`} onChange={v => setSheetEase("jib", v / 100)} testId="jib-slider" />
  </> : null;
  // The detents as buttons: the slider mode's throttle, each a 44 px target.
  const detentButtons = <div className={styles.detents} role="radiogroup" aria-label={tl(copy.hud.throttle)} onPointerDown={leverPick} onPointerMove={leverPick}>
    {copy.throttle.map(d => <button key={d.value} type="button" role="radio" aria-checked={throttle === d.value} data-testid={`throttle-${d.value}`}
      className={`${styles.detent} ${throttle === d.value ? styles.active : ""} ${d.value === 0 ? styles.neutral : ""}`} onClick={() => setLever(d.value)}>{tl(d.label)}</button>)}
  </div>;
  const trimRow = sail ? <>
    <div className={styles.trimRow} role="radiogroup" aria-label={tl(copy.hud.sheets)}>
      {(["trim", "ease"] as const).map(v => <button key={v} type="button" role="radio" aria-checked={sheets === v} data-testid={`sheets-${v}`}
        className={`${styles.detent} ${sheets === v ? styles.active : ""}`} onClick={() => setSheet(v)}>{tl(v === "trim" ? copy.controls.autoTrim : copy.controls.easeAll)}</button>)}
    </div>
    <p className={styles.readout}>{tl(copy.controls.autoTrimNote)}</p>
  </> : null;
  const castOffButton = hud.hasLine ? <button type="button" className={gameScreen ? undefined : styles.control} data-testid="cast-off"
    onClick={() => { runRef.current = castOff(runRef.current, exercise.lines![0].id); }}>{tl(copy.castOff)}</button> : null;
  const toggleCamera = () => { setCameraMode(m => m === "harbour" ? "chase" : "harbour"); setViewTurned(false); };
  const resetView = () => { setViewKey(k => k + 1); setViewTurned(false); };
  const resultPanel = result ? <ResultPanel exercise={exercise} result={result.score} saved={result.saved} tl={tl}
    onRetry={restart} onNext={nextOpen ? () => onNext(next!.id) : undefined} onBack={onBack} /> : null;

  if (gameScreen) {
    // Phone and tablet: the trainers' game screen (rule R-46, point 6; docs/design/UNIFIED-STANDARD.md):
    // the harbour on the whole screen, the bar on top, the instruments in the window's corner, the
    // wheels on the water and every other control behind the dock's menu, as in the Trainer.
    const tabs: DockTab[] = [
      { id: "helm", label: controlLabels.tabs.helm, cards: [{ id: "rudder", title: controlLabels.rudder, node: helmSliders }] },
      sail
        ? { id: "sails", label: controlLabels.tabs.sails, cards: [
          ...(sheetSliders ? [{ id: "main", title: controlLabels.mainsheet, node: sheetSliders }] : []),
          { id: "trim", title: tl(copy.hud.sheets), node: trimRow },
        ] }
        : { id: "engine", label: tl(copy.hud.throttle), cards: [{ id: "throttle", title: tl(copy.hud.throttle), node: detentButtons }] },
      { id: "more", label: controlLabels.tabs.more, cards: [{ id: "attempt", title: tl(copy.restart), node: <div className={styles.toolRow}>
        <button type="button" className={styles.secondary} aria-pressed={hint} onClick={() => setHint(h => !h)}>{tl(hint ? copy.hintHide : copy.hintShow)}</button>
        <button type="button" className={styles.secondary} onClick={restart}>{tl(copy.restart)}</button>
        <button type="button" className={styles.secondary} onClick={onBack}>{tl(copy.back)}</button>
      </div> }] },
    ];
    return <div className={`${trainerScreenClass(embed)} ${styles.gameRoot}`}>
      <h1 className="sr-only">{tl(exercise.title)}</h1>
      <TrainerWorkspace
        embed={embed}
        sceneBar={<SceneBar
          status={<span className={styles.gameStatus}>
            <button type="button" className={styles.gameBack} onClick={onBack} aria-label={tl(copy.back)} title={tl(copy.back)} data-testid="back-to-list">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
            </button>
            <strong>{tl(exercise.title)}</strong>
          </span>}
          actions={<>
            <ViewButton iconOnly label={controlLabels.view} current={tl(cameraMode === "harbour" ? copy.camera.toHarbour : copy.camera.toChase)}
              open={viewsOpen} controls="manoeuvres-views" onToggle={() => setViewsOpen(v => !v)} />
            <BarIconButton label={tl(copy.restart)} onClick={restart} testId="restart">↻</BarIconButton>
            <BarIconButton label={tl(hint ? copy.hintHide : copy.hintShow)} pressed={hint} onClick={() => setHint(h => !h)} testId="hint">?</BarIconButton>
          </>}
        />}
        scene={<div className="absolute inset-0" {...sceneData}>
          <SceneStage style={{ background: HARBOUR_WATER }}>
            {!plan2d && <div className={styles.canvas} role="img" aria-label={tl(copy.scene3dLabel)} data-testid="scene-3d" data-lite={gl.software ? "1" : "0"}>{harbour}</div>}
          </SceneStage>
          {/* The plan without WebGL: in the free window, between the instruments and the subtitle (--trainer-flat-*). */}
          {plan2d && <div className="absolute inset-x-0" style={{ top: "var(--trainer-flat-top, 0px)", bottom: "var(--trainer-flat-bottom, 0px)" }}>{planCanvas}</div>}
          <SceneDrawer id="manoeuvres-views" open={viewsOpen} title={controlLabels.views} closeLabel={controlLabels.close} onClose={() => setViewsOpen(false)}>
            {!plan2d && <DrawerGroup>
              {(["harbour", "chase"] as const).map(m => <DrawerItem key={m} pressed={cameraMode === m} testId={`camera-${m}`}
                onClick={() => { if (cameraMode !== m) toggleCamera(); setViewsOpen(false); }}>{tl(m === "harbour" ? copy.camera.toHarbour : copy.camera.toChase)}</DrawerItem>)}
            </DrawerGroup>}
            <DrawerGroup>
              <DrawerItem pressed={hint} onClick={() => setHint(h => !h)}>{tl(hint ? copy.hintHide : copy.hintShow)}</DrawerItem>
              {!plan2d && viewTurned && <DrawerItem testId="view-reset" onClick={() => { resetView(); setViewsOpen(false); }}>↺ {tl(copy.camera.reset)}</DrawerItem>}
            </DrawerGroup>
            {!plan2d && <p className={styles.meta}>{tl(copy.camera.hint)}</p>}
          </SceneDrawer>
          {result && <ReservedSheet id="manoeuvres-result">{resultPanel}</ReservedSheet>}
        </div>}
        readouts={<dl className={styles.instruments} data-testid="hud">{hudCells}</dl>}
        caption={castOffButton || (hint && !result) ? <>
          {castOffButton}
          {hint && !result && <p className={styles.subtitle}>{tl(exercise.hint)}</p>}
        </> : undefined}
        dock={<ControlDock surface="boat" layout="bottom" prefs={controlPrefs} update={updateControls} hasSheets={sail} rudderAvailable={false} rudderOnly
          defaultFavorites={sail ? ["rudder", "main", "trim"] : ["rudder", "throttle"]} tabs={tabs} wheelDeck={wheelDeck} />}
      />
    </div>;
  }

  return <div className={styles.playPage}>
    <div className={styles.playHeader}>
      <button type="button" className={styles.back} onClick={onBack}>{"← "}{tl(copy.back)}</button>
      <h1 className={styles.playTitle}>{tl(exercise.title)}</h1>
    </div>
    <div className={styles.playGrid}>
      <div className={styles.sceneWrap} {...sceneData}>
        {plan2d ? planCanvas
          : <div className={styles.canvas} role="img" aria-label={tl(copy.scene3dLabel)} data-testid="scene-3d" data-lite={gl.software ? "1" : "0"}>{harbour}</div>}
      </div>
      <div className={styles.side}>
        <dl className={styles.hud}>
          {hudCells}
          <div><dt>{tl(copy.hud.wind)}</dt><dd>{knotsText(lang, hud.wind)}</dd></div>
        </dl>

        {resultPanel ?? <div className={styles.controls} data-testid="controls" data-mode={controlPrefs.mode}>
            {/* The trainer's controls (owner, 2026-12-02: "the rudder settings and the whole control
                machine of the regular trainer, not only arrows"): the helm wheel with the engine lever
                or, under sail, the two sheet wheels, or sliders; the gear opens the same control settings. */}
            <div className={styles.controlsHead}>
              <div className={styles.modeSwitch} role="radiogroup" aria-label={controlLabels.mode}>
                {(["wheels", "sliders"] as const).map(m => <button key={m} type="button" role="radio" aria-checked={controlPrefs.mode === m} data-testid={`mode-${m}`}
                  className={controlPrefs.mode === m ? styles.active : undefined} onClick={() => updateControls({ mode: m })}>{m === "wheels" ? controlLabels.wheels : controlLabels.sliders}</button>)}
              </div>
              <GearButton label={controlLabels.openSettings} onClick={() => setSettingsOpen(o => !o)} className={styles.gear} />
            </div>
            {settingsOpen
              ? <ControlSettingsSheet surface="boat" prefs={controlPrefs} update={updateControls} labels={controlLabels} hasSheets={sail} rudderAvailable={false} rudderOnly
                favorites={[]} defaultFavorites={[]} onClose={() => setSettingsOpen(false)} />
              : <>
                {controlPrefs.mode === "wheels"
                  ? <div className={sail ? styles.deckSail : styles.deckEngine}>{wheelDeck}</div>
                  : <div className={`${styles.dock} ${sail ? styles.dockSail : ""}`}>
                    <div className={styles.steer}>{helmSliders}{sheetSliders}</div>
                    {!sail && detentButtons}
                  </div>}
                {trimRow}
                {castOffButton}
              </>}
          </div>}

        {!result && <div className={styles.toolRow}>
          <button type="button" className={styles.secondary} aria-expanded={hint} onClick={() => setHint(h => !h)}>{tl(hint ? copy.hintHide : copy.hintShow)}</button>
          <button type="button" className={styles.secondary} onClick={restart}>{tl(copy.restart)}</button>
          {!plan2d && <button type="button" className={styles.secondary} data-testid="camera" onClick={toggleCamera}>
            {tl(cameraMode === "harbour" ? copy.camera.toChase : copy.camera.toHarbour)}</button>}
          {!plan2d && viewTurned && <button type="button" className={styles.secondary} data-testid="view-reset" onClick={resetView}>
            {tl(copy.camera.reset)}</button>}
        </div>}
        {!result && !plan2d && <p className={styles.meta}>{tl(copy.camera.hint)}</p>}
        {hint && !result && <p className={styles.hint}>{tl(exercise.hint)}</p>}
      </div>
    </div>
  </div>;
}

/** A panel that takes the controls' place on the game screen (the result of an attempt), like the trainer's drawers. */
function ReservedSheet({ id, children }: { id: string; children: ReactNode }) {
  const host = useReservedPanel(id, true);
  const panel = <div className={styles.reservedSheet} data-trainer-panel role="region">{children}</div>;
  return host ? createPortal(panel, host) : panel;
}

function ResultPanel({ exercise, result, saved, tl, onRetry, onNext, onBack }: {
  exercise: ManoeuvreExercise; result: RunResult; saved: boolean; tl: (t: typeof copy.title) => string; onRetry: () => void; onNext?: () => void; onBack: () => void;
}) {
  const { lang } = useI18n();
  const goal = exercise.target;
  const precision = result.finishError === null ? null : goal.type === "pickup" ? knotsText(lang, result.finishError) : goal.type === "turn" ? `${Math.round(result.finishError)}°` : `${fmt1(result.finishError)} ${RACE_UNITS.metres[lang]}`;
  const missing = useMemo(() => result.missing.filter(m => result.success ? m !== "goal" : m === "goal").slice(0, 2), [result]);
  return <section className={styles.result} data-testid="result" data-stars={result.stars} aria-live="polite">
    <h2 className={styles.subTitle}>{tl(result.success ? copy.result.success : copy.result.timeout)}</h2>
    <p className={styles.bigStars} aria-label={fill(tl(copy.stars), { n: result.stars })}>{starText(result.stars)}</p>
    <dl className={styles.hud}>
      <div><dt>{tl(copy.result.time)}</dt><dd>{clock(result.time)}</dd></div>
      <div><dt>{tl(copy.result.touches)}</dt><dd>{result.touches}</dd></div>
      <div><dt>{tl(copy.result.hits)}</dt><dd>{result.hits}</dd></div>
      <div><dt>{tl(copy.result.hardest)}</dt><dd>{knotsText(lang, result.hardestKn)}</dd></div>
      {precision && <div><dt>{tl(copy.result.precision)}</dt><dd>{precision}</dd></div>}
    </dl>
    {result.stars < 3 && missing.map(m => <p key={m} className={styles.text}>{tl(copy.result.missing[m])}</p>)}
    {!saved && <p className={styles.text} role="alert">{tl(copy.result.saveFailed)}</p>}
    <div className={styles.toolRow}>
      <button type="button" className={styles.primary} onClick={onRetry} data-testid="retry">{tl(copy.retry)}</button>
      {onNext && <button type="button" className={styles.secondary} onClick={onNext}>{tl(copy.next)}</button>}
      <button type="button" className={styles.secondary} onClick={onBack}>{tl(copy.back)}</button>
    </div>
  </section>;
}
