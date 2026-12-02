// The trainers' top view, described once: the water every top view stands on and the
// radar of "Learn to steer" (V1). Three renderers read it and keep no copies:
//   - the site's V1 canvas (src/app/simulator/page.tsx),
//   - the Trainer's top view (src/features/simulator-v3/ui/SceneTop.tsx, the water),
//   - the app's offline Basics screen (mobile/app/simulator-basics, react-native-svg),
//     shown when the bundled page cannot load.
// Pure data and geometry: no DOM, no React, so Metro bundles it for the app too.
//
// Deep water in both themes (TestFlight 74 and 76): the bright wind, force and no-go
// colours were made for dark water and washed out on the pale light-theme water. A
// top view on the light page is a dark card, the same in every trainer.

/** The water under every top view, centre to edge of a radial gradient. */
export const TOP_SEA = Object.freeze({ centre: '#14456e', edge: '#08213b' });

/** Colours of the V1 radar. `*Rgb` entries take an alpha: `rgba(${rgb}, a)`. */
export const BASICS_RADAR = Object.freeze({
  waterCentre: TOP_SEA.centre,
  waterEdge: TOP_SEA.edge,
  waveDot: 'rgba(80, 160, 220, 0.5)',
  waveLine: 'rgba(60, 140, 200, 0.08)',
  noGoFill: 'rgba(255, 50, 50, 0.08)',
  noGoEdge: 'rgba(255, 80, 80, 0.25)',
  /** Point-of-sail sectors: the course colour (sailing-data) at this alpha, as hex. */
  sectorAlphaHex: '08',
  ring: 'rgba(0, 212, 255, 0.08)',
  tickMajor: 'rgba(0, 212, 255, 0.2)',
  tickMinor: 'rgba(0, 212, 255, 0.08)',
  cardinal: 'rgba(0, 212, 255, 0.3)',
  windRgb: '0, 229, 255',
  wakeRgb: '160, 210, 255',
  hullShadow: 'rgba(0, 0, 0, 0.3)',
  hullDark: '#1a2d4d',
  hullLight: '#243a5c',
  hullOutline: 'rgba(0, 212, 255, 0.25)',
  deck: '#2a4570',
  cockpit: 'rgba(10, 22, 40, 0.6)',
  cockpitEdge: 'rgba(0, 212, 255, 0.15)',
  sailLightRgb: '232, 238, 244',
  sailDarkRgb: '176, 196, 216',
  sailEdge: 'rgba(200, 220, 240, 0.5)',
  sailLuffing: 'rgba(200, 220, 240, 0.3)',
  batten: 'rgba(180, 200, 220, 0.15)',
  spar: '#8899aa',
  forestay: 'rgba(150, 170, 190, 0.3)',
  backstay: 'rgba(150, 170, 190, 0.2)',
  bow: '#00d4ff',
  headingLine: 'rgba(0, 212, 255, 0.15)',
  /** Course colour of the wind-angle arc, as a hex alpha after the course colour. */
  arcAlphaHex: '60',
});

/**
 * Sizes as fractions of the scene's width (`w`), or of the boat's length where noted.
 * The radar is centred on the boat; bearings are compass degrees, 0 = up.
 */
export const RADAR_GEOMETRY = Object.freeze({
  ring: 0.42,
  tickMajorInner: 0.39,
  tickMinorInner: 0.41,
  noGo: 0.45,
  sectors: 0.42,
  cardinals: 0.45,
  windFrom: 0.38,
  windLength: 0.15,
  windHead: 0.025,
  windLabelGap: 0.04,
  angleArc: 0.18,
  boatLength: 0.14,
  boatWidth: 0.035,
  /** The wake starts this far behind the centre and its V lines reach this far at full speed. */
  wakeFrom: 0.06,
  wakeLength: 0.12,
  mastRadius: 0.005,
  /** Fractions of the boat's length from its centre, negative toward the bow. */
  mast: -0.08,
  jibTack: -0.48,
  mainFoot: 0.45,
  cockpit: 0.2,
  bowDot: -0.52,
  headingFrom: -0.55,
  /** The deck: the hull outline scaled (length, width) and moved aft by a fraction of the length. */
  deckLength: 0.85,
  deckWidth: 0.7,
  deckShift: 0.02,
  /** Cockpit ellipse half-axes: of the boat's width and of its length. */
  cockpitHalfWidth: 0.45,
  cockpitHalfLength: 0.1,
  /** Pixels, not fractions: the hull's shadow offset and the bow dot's radius. */
  shadowOffsetPx: 3,
  bowDotPx: 3,
});

export type Point = readonly [number, number];
/** One cubic Bezier segment: two control points and the end point. */
export type Cubic = readonly [number, number, number, number, number, number];

/**
 * Hull outline seen from above, bow up, centred on (0, offsetY): a start point and four
 * cubic segments (port side, port quarter, starboard quarter, starboard side). The
 * offsets reproduce V1's shadow (shifted and a little wider) and deck (inset) exactly.
 */
export function hullCurves(length: number, width: number, offsetX = 0, offsetY = 0): { start: Point; curves: Cubic[] } {
  const bow = -length * 0.5 + offsetY;
  const stern = length * 0.5 + offsetY;
  const mid = offsetY;
  const half = width + offsetX;
  const x = (v: number) => v + offsetX;
  return {
    start: [offsetX, bow],
    curves: [
      [x(-half * 0.3), bow + length * 0.15, x(-half), mid - length * 0.1, x(-half * 0.9), mid + length * 0.15],
      [x(-half * 0.85), stern - length * 0.15, x(-half * 0.5), stern - length * 0.05, offsetX, stern],
      [x(half * 0.5), stern - length * 0.05, x(half * 0.85), stern - length * 0.15, x(half * 0.9), mid + length * 0.15],
      [x(half), mid - length * 0.1, x(half * 0.3), bow + length * 0.15, offsetX, bow],
    ],
  };
}

/** The hull outline as an SVG path (react-native-svg and anything else that takes `d`). */
export function hullPath(length: number, width: number, offsetX = 0, offsetY = 0): string {
  const { start, curves } = hullCurves(length, width, offsetX, offsetY);
  const n = (v: number) => Number(v.toFixed(2));
  return `M${n(start[0])} ${n(start[1])}` + curves.map(c => `C${c.map(n).join(' ')}`).join('') + 'Z';
}

/**
 * Sails and boom in the boat's frame (bow up), for a sail angle off the centreline in
 * degrees and the tack (`tackSign` +1 on port: sails to starboard, -1 on starboard).
 * Quadratic curves: [control x, control y, end x, end y].
 */
export function sailShapes(length: number, width: number, sailDeg: number, tackSign: 1 | -1) {
  const g = RADAR_GEOMETRY;
  const mast = length * g.mast;
  const tack = length * g.jibTack;
  const sail = (sailDeg * tackSign * Math.PI) / 180;
  const jibSpread = width * (0.6 + sailDeg / 120);
  const mainFoot = mast + length * g.mainFoot;
  const mainSpread = width * (0.8 + sailDeg / 100);
  const mainX = Math.sin(sail) * mainSpread;
  const mainMid = (mast + mainFoot) / 2;
  return {
    mast,
    jib: { from: [0, mast] as Point, curve: [Math.sin(sail) * jibSpread * 0.7, (tack + mast) / 2, 0, tack] as const },
    main: {
      from: [0, mast] as Point,
      /** How far the sail stands out from the centreline at its fullest. */
      belly: mainX,
      leech: [mainX * 1.1, mainMid - length * 0.05, mainX * 0.8, mainFoot] as const,
      foot: [0, mainFoot] as Point,
      /** Battens from the luff (x = 0) to x, a quarter, a half and three quarters down. */
      battens: [1, 2, 3].map(i => {
        const f = i / 4;
        return { y: mast + (mainFoot - mast) * f, x: Math.sin(sail) * mainSpread * (1 - f * 0.3) * f * 0.9 };
      }),
    },
    boom: { from: [0, mast] as Point, to: [mainX * 0.8, mainFoot] as Point },
  };
}
