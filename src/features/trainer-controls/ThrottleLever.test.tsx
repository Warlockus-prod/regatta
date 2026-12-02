import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThrottleLever, detentAt, stepDetent } from "./ThrottleLever";

beforeEach(() => vi.stubGlobal("React", React));
afterEach(() => vi.unstubAllGlobals());

// Owner 2026-12-02, one control everywhere: the engine is one lever with detents, ahead up,
// astern down, neutral in the middle. Contract: a finger picks the detent under it, a key
// steps one detent and never runs past the ends, and VoiceOver hears the detent's name.
const DETENTS = [
  { value: 1, label: "Full ahead" },
  { value: 0.5, label: "Slow ahead" },
  { value: 0, label: "Neutral" },
  { value: -0.5, label: "Slow astern" },
  { value: -1, label: "Full astern" },
];
const VALUES = DETENTS.map(d => d.value);

describe("engine lever detents", () => {
  it("picks the detent under the finger, top to bottom, and clamps outside the track", () => {
    expect([0, 0.19, 0.2, 0.5, 0.79, 0.99].map(r => detentAt(r, 5))).toEqual([0, 0, 1, 2, 3, 4]);
    expect(detentAt(-0.3, 5)).toBe(0);
    expect(detentAt(1.4, 5)).toBe(4);
    expect(detentAt(Number.NaN, 5)).toBe(0);
    expect(detentAt(0.5, 0)).toBe(0);
  });

  it("steps one detent per key, up is ahead, and stops at both ends", () => {
    expect(stepDetent(VALUES, 0, 1)).toBe(0.5);
    expect(stepDetent(VALUES, 0.5, 1)).toBe(1);
    expect(stepDetent(VALUES, 1, 1)).toBe(1);
    expect(stepDetent(VALUES, 0, -1)).toBe(-0.5);
    expect(stepDetent(VALUES, -1, -1)).toBe(-1);
    expect(stepDetent(VALUES, -0.5, Infinity)).toBe(1);
    expect(stepDetent(VALUES, 0.5, -Infinity)).toBe(-1);
  });

  it("counts from neutral when the engine is between detents", () => {
    expect(stepDetent(VALUES, 0.3, 1)).toBe(0.5);
    expect(stepDetent(VALUES, 0.3, -1)).toBe(-0.5);
    expect(stepDetent([], 0.3, 1)).toBe(0.3);
  });

  it("is one adjustable control that names its detent", () => {
    const html = renderToStaticMarkup(<ThrottleLever detents={DETENTS} value={-0.5} onChange={() => {}} label="Throttle" />);
    expect(html).toMatch(/role="slider"[^>]*aria-label="Throttle"[^>]*aria-orientation="vertical"[^>]*aria-valuetext="Slow astern"[^>]*aria-valuenow="-0.5"[^>]*aria-valuemin="-1"[^>]*aria-valuemax="1"/);
    expect(html).toContain('data-testid="throttle-lever" data-value="-0.5"');
    expect(html.match(/<li/g)).toHaveLength(5);
    expect(html).toContain('data-active="true">Slow astern');
  });
});
