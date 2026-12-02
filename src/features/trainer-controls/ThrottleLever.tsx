'use client';

import { useRef, type CSSProperties } from "react";
import styles from "./TrainerControls.module.css";

// The engine's single lever (owner 2026-12-02: "the controls are the same everywhere"):
// a motor surface puts it next to the helm wheel in the shared deck (WheelDeck `aside`),
// so steering under engine looks and works the same in every module. Like the wheels it
// is one direct-manipulation control: a finger anywhere on it picks the nearest detent,
// arrow keys step one detent, and role="slider" gives VoiceOver an adjustable control
// with the detent's name. Ahead is up, astern is down, neutral in the middle.

export interface LeverDetent { value: number; label: string }

/** The detent under a point at `ratio` (0 = top, 1 = bottom) of a lever with `count` detents. */
export function detentAt(ratio: number, count: number): number {
  if (count <= 0) return 0;
  return Math.max(0, Math.min(count - 1, Math.floor((Number.isFinite(ratio) ? ratio : 0) * count)));
}

/**
 * The detent `steps` away from the current value (positive = up, towards full ahead;
 * +-Infinity = to the end). A value that is not a detent counts from the middle one.
 */
export function stepDetent(values: readonly number[], current: number, steps: number): number {
  if (!values.length) return current;
  const found = values.indexOf(current);
  const from = found < 0 ? Math.floor(values.length / 2) : found;
  const to = steps === Infinity ? 0 : steps === -Infinity ? values.length - 1 : Math.max(0, Math.min(values.length - 1, from - steps));
  return values[to];
}

export function ThrottleLever(props: {
  /** Top to bottom: full ahead first, full astern last. */
  detents: readonly LeverDetent[];
  value: number;
  onChange: (value: number) => void;
  /** The lever's name, e.g. "Throttle". */
  label: string;
  style?: CSSProperties;
  testId?: string;
}) {
  const { detents, value, onChange, label, style, testId = "throttle-lever" } = props;
  const ref = useRef<HTMLDivElement>(null);
  const index = Math.max(0, detents.findIndex(d => d.value === value));
  const current = detents[index];
  const values = detents.map(d => d.value);
  const pick = (clientY: number) => {
    const track = ref.current?.querySelector<HTMLElement>("[data-lever-track]") ?? ref.current;
    if (!track) return;
    const r = track.getBoundingClientRect();
    const next = detents[detentAt((clientY - r.top) / Math.max(1, r.height), detents.length)];
    if (next && next.value !== value) onChange(next.value);
  };
  return (
    <div
      ref={ref}
      className={styles.lever}
      style={style}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuetext={current?.label}
      aria-valuenow={current?.value ?? 0}
      aria-valuemin={Math.min(...values)}
      aria-valuemax={Math.max(...values)}
      data-testid={testId}
      data-value={current?.value ?? 0}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        try { ref.current?.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
        pick(e.clientY);
        e.preventDefault();
      }}
      onPointerMove={(e) => { if (ref.current?.hasPointerCapture?.(e.pointerId)) pick(e.clientY); }}
      onKeyDown={(e) => {
        const map: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: Infinity, Home: Infinity, PageDown: -Infinity, End: -Infinity };
        const steps = map[e.key];
        if (steps === undefined) return;
        e.preventDefault();
        // The page's own arrow keys (steering, the lever) must not see this press a second time.
        e.stopPropagation();
        const next = stepDetent(values, value, steps);
        if (next !== value) onChange(next);
      }}
    >
      <div className={styles.leverBody}>
        <div className={styles.leverTrack} data-lever-track aria-hidden="true">
          {detents.map((d, i) => <span key={d.value} className={styles.leverNotch} data-neutral={d.value === 0 || undefined} style={{ top: `${((i + 0.5) / detents.length) * 100}%` }} />)}
          <span className={styles.leverHandle} style={{ top: `${((index + 0.5) / detents.length) * 100}%` }} />
        </div>
        <ol className={styles.leverScale} aria-hidden="true">
          {detents.map(d => <li key={d.value} data-active={d.value === value || undefined} data-neutral={d.value === 0 || undefined}>{d.label}</li>)}
        </ol>
      </div>
      <div className={styles.leverCaption}><b>{label}</b></div>
    </div>
  );
}
