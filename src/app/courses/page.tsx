'use client';

import { Fragment, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { legacyPick, legacyPickArray, pickLocalized, type Lang } from '@/lib/languages';
import { NO_GO_GLOSSARY_HREF, NO_GO_LINK } from '@/data/no-go-zone';
import { maneuvers, pointsOfSail, type Maneuver, type PointOfSail } from '@/data/sailing-data';
import { manoeuvres } from '@/data/sailing-lab/sources';
import { useI18n } from '@/lib/i18n';
import ContentFooterNav from '@/components/ContentFooterNavLoader';
import { SubjectVisuals } from '@/components/visuals/SubjectVisuals';
import { UI_TERMS } from '@/lib/product/ui-terms';

// Map the neon points-of-sail palette (tuned for the dark ocean) to
// theme-aware CSS vars, so the compass + detail cards stay legible on the
// light theme's white cards. Unknown colors pass through unchanged.
const NEON_TO_CAT: Record<string, string> = {
  '#44ff88': 'var(--cat-green)',
  '#44aaff': 'var(--cat-blue)',
  '#ff8844': 'var(--cat-orange)',
  '#ffdd44': 'var(--cat-amber)',
  '#ffaa00': 'var(--cat-amber)',
  '#8844ff': 'var(--cat-purple)',
  '#ff4444': 'var(--cat-red)',
  '#00d4ff': 'var(--cat-cyan)',
};
function tc(hex: string): string {
  return NEON_TO_CAT[(hex || '').toLowerCase()] ?? hex;
}

// Pick the point-of-sail display fields for the current language. Every word on
// the page is in the reader's language (audit 2026-11-28, finding 14: English
// anchors under Russian titles read as untranslated text).
function posName(p: PointOfSail, lang: Lang): string {
  return legacyPick(p, 'name', lang);
}
function posDescription(p: PointOfSail, lang: Lang): string {
  return legacyPick(p, 'description', lang);
}
function posSailWork(p: PointOfSail, lang: Lang): string {
  return legacyPick(p, 'sailWork', lang);
}

// --- Geometry helpers ---
const DEG = Math.PI / 180;
// Round trig results to 2 decimals: the server and the browser can disagree on
// the last digit of sin/cos, and SSR'd SVG attributes then fail to hydrate.
const r2 = (n: number) => Math.round(n * 100) / 100;
const polarToCart = (cx: number, cy: number, r: number, deg: number) => ({
  x: Math.round((cx + r * Math.sin(deg * DEG)) * 100) / 100,
  y: Math.round((cy - r * Math.cos(deg * DEG)) * 100) / 100,
});
const arcPath = (
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
) => {
  const s = polarToCart(cx, cy, r, startDeg);
  const e = polarToCart(cx, cy, r, endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M${cx},${cy} L${s.x},${s.y} A${r},${r} 0 ${large} 1 ${e.x},${e.y} Z`;
};

// --- Small yacht SVG at a given position in the diagram ---
function YachtIcon({
  cx,
  cy,
  angle,
  sailAngle,
  color,
  size = 18,
  mirror = false,
}: {
  cx: number;
  cy: number;
  angle: number;
  sailAngle: number;
  color: string;
  size?: number;
  mirror?: boolean;
}) {
  const effectiveSail = mirror ? -sailAngle : sailAngle;
  const jibFactor = Math.abs(sailAngle) < 45 ? 0.75 : 0.55;
  const jibSail = effectiveSail * jibFactor;
  const mastTop = -size * 0.55;
  const boomEndX = r2(Math.sin(effectiveSail * DEG) * size * 0.45);
  const boomEndY = r2(mastTop + Math.cos(effectiveSail * DEG) * size * 0.4);
  const forestayY = -size * 0.6;
  const jibClewX = r2(Math.sin(jibSail * DEG) * size * 0.28);
  const jibClewY = r2(forestayY + Math.cos(jibSail * DEG) * size * 0.35);
  // Wing-on-wing: at running / broad-reach the jib is set on the OPPOSITE side of the
  // main to catch wind that the mainsail would otherwise blanket.
  const wingOnWing = Math.abs(sailAngle) >= 75;
  const wowJibX = -jibClewX;
  const wowJibY = jibClewY;
  return (
    <g transform={`translate(${cx},${cy}) rotate(${angle})`}>
      {/* Hull with a bow triangle marker so orientation is unambiguous */}
      <ellipse
        rx={size * 0.22}
        ry={size * 0.7}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        opacity={0.9}
      />
      <polygon
        points={`${-size * 0.12},${-size * 0.66} ${size * 0.12},${-size * 0.66} 0,${-size * 0.78}`}
        fill={color}
        opacity={0.7}
      />
      {/* Mast */}
      <line x1={0} y1={-size * 0.15} x2={0} y2={mastTop} stroke="var(--sail-color)" strokeWidth={1.2} />
      {/* Jib (стаксель) - triangle forward of mast (OR on opposite side when wing-on-wing) */}
      {wingOnWing ? (
        <path
          d={`M 0 ${forestayY} L ${wowJibX} ${wowJibY} L 0 ${wowJibY} Z`}
          fill={color}
          fillOpacity={0.22}
          stroke={color}
          strokeWidth={1.1}
          strokeLinejoin="round"
          strokeDasharray="2 1.5"
          opacity={0.85}
        />
      ) : (
        <path
          d={`M 0 ${forestayY} L ${jibClewX} ${jibClewY} L 0 ${jibClewY} Z`}
          fill={color}
          fillOpacity={0.22}
          stroke={color}
          strokeWidth={1.2}
          strokeLinejoin="round"
          opacity={0.9}
        />
      )}
      {/* Mainsail (грот) - triangle aft of mast */}
      <path
        d={`M 0 ${mastTop} L ${boomEndX} ${boomEndY} L 0 ${boomEndY} Z`}
        fill={color}
        fillOpacity={0.35}
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
        opacity={0.95}
      />
    </g>
  );
}

// --- The full circular diagram ---
//
// Audit 2026-11-28 (findings 9 and 14): the labels were drawn at 8-11 units in a
// 600-unit picture, about 5-6 px on a phone, with English beside Russian and the
// tacks the wrong way round. The picture is now 480 units wide, so on a 390 px
// phone (about 326 px of picture) every label is at least 12 px, and each word is
// in the reader's language. With the wind from the top, a boat on the right half
// heads right and takes the wind over its left (port) side: the right half is the
// port tack, the left half the starboard tack.
const VIEW_W = 480;
const VIEW_H = 470;
const LABEL = 19;
const CX = VIEW_W / 2;
const CY = 250;
const MAIN_R = 128;
/** Sector edges marked with their angle (the cards give the same ranges): 40, 60, 110 and 160 degrees. */
const EDGES = pointsOfSail.map((p) => p.angleMax).filter((deg) => deg < 180);

/** One or two lines for a label beside the circle: a long name breaks at the space nearest its middle. */
function labelLines(name: string): string[] {
  const short = name.split(' / ')[0];
  if (short.length <= 9) return [short];
  const spaces = [...short.matchAll(/[ -]/g)].map((m) => m.index ?? 0);
  if (!spaces.length) return [short];
  const at = spaces.reduce((best, i) => (Math.abs(i - short.length / 2) < Math.abs(best - short.length / 2) ? i : best));
  return short[at] === '-' ? [short.slice(0, at + 1), short.slice(at + 1)] : [short.slice(0, at), short.slice(at + 1)];
}

function WindDiagram({
  activeId,
  onSelect,
  lang,
}: {
  activeId: string | null;
  onSelect: (id: string | null) => void;
  lang: Lang;
}) {
  const { tl } = useI18n();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const effectiveId = hoveredId ?? activeId;

  // Each point of sail gets a mirrored pair of sectors; the no-go zone is one sector across the top.
  const sectors = useMemo(() => pointsOfSail.flatMap((p) => p.angleMin === 0
    ? [{ point: p, d: arcPath(CX, CY, MAIN_R, -p.angleMax, p.angleMax) }]
    : [
      { point: p, d: arcPath(CX, CY, MAIN_R, p.angleMin, p.angleMax) },
      { point: p, d: arcPath(CX, CY, MAIN_R, 360 - p.angleMax, 360 - p.angleMin) },
    ]), []);

  // A yacht in the middle of every sector, its sails on the leeward side.
  const yachts = useMemo(() => pointsOfSail.flatMap((p) => {
    if (p.id === 'in-irons') {
      const at = polarToCart(CX, CY, MAIN_R * 0.42, 0);
      return [{ id: p.id, ...at, angle: 0, sailAngle: p.sailAngle, color: p.color, mirror: false }];
    }
    const mid = (p.angleMin + p.angleMax) / 2;
    // Inside the angle labels; the two running yachts sit farther out so they do not touch.
    const r = MAIN_R * (p.angleMax === 180 ? 0.62 : 0.5);
    const right = polarToCart(CX, CY, r, mid), left = polarToCart(CX, CY, r, 360 - mid);
    return [
      { id: p.id, ...right, angle: mid, sailAngle: p.sailAngle, color: p.color, mirror: false },
      { id: p.id, ...left, angle: 360 - mid, sailAngle: p.sailAngle, color: p.color, mirror: true },
    ];
  }), []);

  const windTop = 34;
  const windEnd = CY - MAIN_R - 8;
  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className="w-full max-w-[480px] mx-auto select-none"
      data-testid="courses-wind-diagram"
    >
      {/* Wind from the top */}
      <text x={CX} y={18} textAnchor="middle" dominantBaseline="central" fill="var(--wind-color)" fontSize={LABEL} fontWeight={700}>
        {tl({ ru: 'Ветер', en: 'Wind', pl: 'Wiatr', es: 'Viento', fr: 'Vent', de: 'Wind', it: 'Vento' })}
      </text>
      <line x1={CX} y1={windTop} x2={CX} y2={windEnd - 10} stroke="var(--wind-color)" strokeWidth={3} strokeLinecap="round" />
      <polygon points={`${CX},${windEnd} ${CX - 8},${windEnd - 13} ${CX + 8},${windEnd - 13}`} fill="var(--wind-color)" />

      {/* Sectors */}
      {sectors.map((s, i) => {
        const isActive = effectiveId === s.point.id;
        return (
          <path
            key={i}
            d={s.d}
            fill={tc(s.point.color)}
            fillOpacity={isActive ? 0.3 : 0.12}
            stroke={tc(s.point.color)}
            strokeWidth={isActive ? 2 : 1}
            strokeOpacity={isActive ? 0.9 : 0.4}
            style={{ cursor: 'pointer', transition: 'fill-opacity 0.2s, stroke-width 0.2s' }}
            onMouseEnter={() => setHoveredId(s.point.id)}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() => onSelect(activeId === s.point.id ? null : s.point.id)}
          />
        );
      })}
      <circle cx={CX} cy={CY} r={MAIN_R} fill="none" stroke="var(--border-subtle)" strokeWidth={1.5} />
      <line x1={CX} y1={CY - MAIN_R} x2={CX} y2={CY + MAIN_R} stroke="var(--border-subtle)" strokeWidth={1} strokeDasharray="4 4" />

      {/* The sector edges, with their angle on the right half */}
      {EDGES.flatMap((deg) => [deg, 360 - deg]).map((deg) => {
        const a = polarToCart(CX, CY, MAIN_R - 9, deg), b = polarToCart(CX, CY, MAIN_R, deg);
        return <line key={deg} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--text-muted)" strokeWidth={1.5} />;
      })}
      {EDGES.map((deg) => {
        const at = polarToCart(CX, CY, MAIN_R - (deg >= 100 ? 23 : 16), deg);
        // A halo in the card colour keeps the number readable over the sector edge.
        return (
          <text key={deg} x={at.x} y={at.y} textAnchor="middle" dominantBaseline="central" fill="var(--text-secondary)" fontSize={LABEL - 1} fontWeight={600}
            stroke="var(--bg-card)" strokeWidth={5} strokeLinejoin="round" paintOrder="stroke">
            {deg}°
          </text>
        );
      })}

      {/* The name of each point of sail, on both sides */}
      {pointsOfSail.map((p) => {
        const fill = effectiveId === p.id ? tc(p.color) : 'var(--text-primary)';
        if (p.id === 'in-irons') {
          return (
            <text key={p.id} x={CX} y={CY - MAIN_R + 24} textAnchor="middle" dominantBaseline="central" fill={fill} fontSize={LABEL} fontWeight={600}
              stroke="var(--bg-card)" strokeWidth={5} strokeLinejoin="round" paintOrder="stroke">
              {posName(p, lang)}
            </text>
          );
        }
        const mid = (p.angleMin + p.angleMax) / 2;
        const lines = labelLines(posName(p, lang));
        return [polarToCart(CX, CY, MAIN_R + 12, mid), polarToCart(CX, CY, MAIN_R + 12, 360 - mid)].map((at, side) => (
          <text key={`${p.id}-${side}`} x={at.x} y={at.y} textAnchor={side === 0 ? 'start' : 'end'} fill={fill} fontSize={LABEL} fontWeight={600}>
            {lines.map((line, i) => (
              <tspan key={i} x={at.x} dy={i === 0 ? `${0.35 - (lines.length - 1) * 0.55}em` : '1.1em'}>{line}</tspan>
            ))}
          </text>
        ));
      })}

      {/* Yachts */}
      {yachts.map((y, i) => (
        <YachtIcon
          key={i}
          cx={y.x}
          cy={y.y}
          angle={y.angle}
          sailAngle={y.sailAngle}
          color={effectiveId === y.id ? tc(y.color) : 'var(--text-muted)'}
          size={effectiveId === y.id ? 32 : 26}
          mirror={y.mirror}
        />
      ))}

      {/* Which tack each half is: the wind comes over the port side on the right, over the starboard side on the left. */}
      <text x={CX - 120} y={VIEW_H - 16} textAnchor="middle" fill="var(--text-secondary)" fontSize={LABEL} fontWeight={600}>
        {tl({ ru: 'Правый галс', en: 'Starboard tack', pl: 'Prawy hals', es: 'Amurado a estribor', fr: 'Tribord amures', de: 'Steuerbordbug', it: 'Mure a dritta' })}
      </text>
      <text x={CX + 120} y={VIEW_H - 16} textAnchor="middle" fill="var(--text-secondary)" fontSize={LABEL} fontWeight={600}>
        {tl({ ru: 'Левый галс', en: 'Port tack', pl: 'Lewy hals', es: 'Amurado a babor', fr: 'Bâbord amures', de: 'Backbordbug', it: 'Mure a sinistra' })}
      </text>
    </svg>
  );
}

// --- Speed bar ---
function SpeedBar({ factor, color }: { factor: number; color: string }) {
  const { tl } = useI18n();
  const pct = Math.round(factor * 100);
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-[var(--text-muted)] w-20 shrink-0">{tl({
        ru: 'Скорость',
        en: 'Speed',
        pl: 'Prędkość',
        es: 'Velocidad',
        fr: 'Vitesse',
        de: 'Geschwindigkeit',
        it: 'Velocità',
      })}</span>
      <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(127,127,127,0.18)' }}>
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${color}66, ${color})`,
            transition: 'width 0.5s ease',
          }}
        />
      </div>
      <span className="text-xs font-mono w-10 text-right" style={{ color }}>
        {pct}%
      </span>
    </div>
  );
}

// --- Small sail angle illustration for detail cards ---
//
// The wind ALWAYS comes from the top of the thumbnail. What changes per point
// of sail is the BOAT orientation relative to that wind: the bow rotates by
// the course's TWA (mid of angleMin/angleMax). In-irons ~= bow pointing
// straight up; beam reach ~= bow to the right; running ~= bow pointing down.
//
// The sail always sits on the leeward side of the boat at its trimmed angle.
function SailAngleIllustration({
  sailAngle,
  color,
  speedFactor,
  twa,
}: {
  sailAngle: number;
  color: string;
  speedFactor: number;
  /** Mid-angle of the point-of-sail range in degrees (0 = into wind, 180 = running). */
  twa: number;
}) {
  const size = 64;
  const cx = size / 2;
  const cy = size / 2;
  const hullLen = 22;
  const mastTop = cy - hullLen * 0.6;
  const sailLen = 20;
  // Main sail sits on the leeward side of the boat (in boat frame: starboard
  // side when wind hits from port; we pick starboard for the illustration so
  // rotation shows it swinging naturally).
  const sailEndX = r2(cx + Math.sin(sailAngle * DEG) * sailLen);
  const sailEndY = r2(mastTop + Math.cos(sailAngle * DEG) * sailLen * 0.4);
  // Wing-on-wing for very deep downwind courses.
  const wingOnWing = sailAngle >= 75;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      {/* Wind indicator - always at the top, wind blows DOWN into the scene. */}
      <line x1={cx} y1={4} x2={cx} y2={14} stroke="var(--wind-color)" strokeWidth={1.2} opacity={0.5} />
      <polygon points={`${cx},16 ${cx - 3},10 ${cx + 3},10`} fill="var(--wind-color)" opacity={0.5} />

      {/* Boat + rig rotated by TWA so the relationship to the wind is visible.
          twa in [0, 180], rotated clockwise from "bow-up". */}
      <g transform={`rotate(${twa} ${cx} ${cy})`}>
        {/* Hull */}
        <ellipse
          cx={cx}
          cy={cy + 4}
          rx={5}
          ry={hullLen * 0.65}
          fill="none"
          stroke={color}
          strokeWidth={1.5}
          opacity={0.7}
        />
        {/* Bow marker - small dot at the bow so the user sees which end points where. */}
        <circle cx={cx} cy={cy + 4 - hullLen * 0.65} r={1.3} fill={color} />
        {/* Mast */}
        <line x1={cx} y1={cy - 2} x2={cx} y2={mastTop} stroke="var(--sail-color)" strokeWidth={1.5} />
        {/* Mainsail as a small triangle so it reads as a sail, not just a stick. */}
        <path
          d={`M ${cx} ${mastTop} L ${sailEndX} ${sailEndY} L ${cx} ${sailEndY} Z`}
          fill={color}
          fillOpacity={0.35}
          stroke={color}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        {/* Wing-on-wing jib on opposite side for running / broad reach */}
        {wingOnWing && (() => {
          const jibEndX = r2(cx - Math.sin(sailAngle * DEG) * sailLen * 0.7);
          const jibEndY = r2(mastTop + 4 + Math.cos(sailAngle * DEG) * sailLen * 0.4);
          return (
            <path
              d={`M ${cx} ${mastTop + 4} L ${jibEndX} ${jibEndY} L ${cx} ${jibEndY} Z`}
              fill={color}
              fillOpacity={0.18}
              stroke={color}
              strokeWidth={1.2}
              strokeLinejoin="round"
              strokeDasharray="2 1.5"
            />
          );
        })()}
      </g>

      {/* Speed indicator dots (stays in world frame so they read top-to-bottom
          consistently regardless of boat orientation) */}
      {speedFactor > 0 && (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <circle
              key={i}
              cx={size - 4}
              cy={size - 8 - i * 6}
              r={2}
              fill={i < Math.round(speedFactor * 5) ? color : 'rgba(127,127,127,0.25)'}
            />
          ))}
        </g>
      )}
    </svg>
  );
}

// --- Detail card for a point of sail ---
function DetailCard({
  point,
  isActive,
  onSelect,
  lang,
}: {
  point: PointOfSail;
  isActive: boolean;
  onSelect: () => void;
  lang: Lang;
}) {
  return (
    <button
      onClick={onSelect}
      className={`card p-5 text-left w-full transition-all duration-300 ${
        isActive ? 'ring-1 scale-[1.01]' : ''
      }`}
      style={{
        borderColor: isActive ? tc(point.color) : undefined,
        boxShadow: isActive ? `0 4px 24px ${point.color}22` : undefined,
        outlineColor: isActive ? tc(point.color) : undefined,
      }}
    >
      <div className="flex gap-4">
        {/* Sail angle illustration */}
        <SailAngleIllustration
          sailAngle={point.sailAngle}
          color={tc(point.color)}
          speedFactor={point.speedFactor}
          twa={(point.angleMin + point.angleMax) / 2}
        />

        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h3 className="text-lg font-bold leading-tight" style={{ color: tc(point.color)}}>
                {posName(point, lang)}
              </h3>
            </div>
            {/* Color-coded angle badge */}
            <span
              className="badge shrink-0"
              style={{
                background: `${point.color}1a`,
                color: tc(point.color),
                border: `1px solid ${point.color}33`,
              }}
            >
              {point.angleMin === 0 && point.angleMax === 45
                ? `0-${point.angleMax}\u00B0`
                : `${point.angleMin}-${point.angleMax}\u00B0`}
            </span>
          </div>

          {/* Description */}
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-3">
            {posDescription(point, lang)}
          </p>

          {/* Sail work */}
          <div className="flex items-center gap-2 mb-3">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke={tc(point.color)}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
            >
              <path d="M12 2L2 22h20L12 2z" />
            </svg>
            <span className="text-sm" style={{ color: tc(point.color)}}>
              {posSailWork(point, lang)}
            </span>
          </div>

          {/* Speed bar */}
          <SpeedBar factor={point.speedFactor} color={tc(point.color)} />
        </div>
      </div>
    </button>
  );
}

// --- Main page component ---
// --- Turns: tacking and jibing as procedures ---

// The maneuvers that carry a step-by-step procedure (tacking and jibing).
const TURNS = maneuvers.filter((m) => (m.stepsRu?.length ?? 0) > 0);

// Calm cards (audit 2026-11-28, finding 17): cyan marks only actions, so the two
// turns share the page's neutral surface and only their numbers stand out.
// Numbers are what people forget first, so they stand out in the step text.
function WithNumbers({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\d+(?:-\d+)?)/).map((part, i) => (
        <Fragment key={i}>
          {i % 2 === 1 ? <strong className="font-semibold text-[var(--text-primary)]">{part}</strong> : part}
        </Fragment>
      ))}
    </>
  );
}

function TurnCard({ maneuver }: { maneuver: Maneuver }) {
  const { lang, tl } = useI18n();
  const heading = 'text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2';
  return (
    <article className="rounded-xl p-5 sm:p-6 bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
      <h3 className="text-lg font-semibold text-[var(--text-primary)]">
        {legacyPick(maneuver, 'name', lang)}
      </h3>
      <p className="text-sm text-[var(--text-secondary)] leading-relaxed mt-1 mb-4">
        {legacyPick(maneuver, 'description', lang)}
      </p>
      {/* Package 32: the turn's schematic and a frame of it on the water, the same pair every section shows. */}
      <SubjectVisuals id={maneuver.id} name={legacyPick(maneuver, 'name', lang)} className="mb-5"
        labels={{ diagram: UI_TERMS.visualDiagram[lang], picture: UI_TERMS.visualOnWater[lang] }} />

      <h4 className={heading}>
        {tl({ ru: 'Команды', en: 'Calls', pl: 'Komendy', es: 'Órdenes', fr: 'Ordres', de: 'Kommandos', it: 'Comandi' })}
      </h4>
      <ol className="space-y-2 mb-5">
        {legacyPickArray(maneuver, 'commands', lang).map((command, i) => (
          <li
            key={i}
            className="rounded-lg px-3 py-2 text-sm leading-relaxed text-[var(--text-primary)] bg-[var(--bg-card)] border border-[var(--border-subtle)]"
          >
            {command}
          </li>
        ))}
      </ol>

      <h4 className={heading}>
        {tl({
          ru: 'По шагам',
          en: 'Step by step',
          pl: 'Krok po kroku',
          es: 'Paso a paso',
          fr: 'Étape par étape',
          de: 'Schritt für Schritt',
          it: 'Passo dopo passo',
        })}
      </h4>
      <ol className="space-y-2.5 mb-5">
        {legacyPickArray(maneuver, 'steps', lang).map((step, i) => (
          <li key={i} className="flex gap-3 text-sm leading-relaxed">
            <span
              className="shrink-0 w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              {i + 1}
            </span>
            <span className="text-[var(--text-primary)]">
              <WithNumbers text={step} />
            </span>
          </li>
        ))}
      </ol>

      <h4 className={heading}>
        {tl({
          ru: 'Частые ошибки',
          en: 'Common mistakes',
          pl: 'Częste błędy',
          es: 'Errores frecuentes',
          fr: 'Erreurs fréquentes',
          de: 'Häufige Fehler',
          it: 'Errori frequenti',
        })}
      </h4>
      <ul className="space-y-2">
        {legacyPickArray(maneuver, 'mistakes', lang).map((mistake, i) => (
          <li key={i} className="flex gap-3 text-sm leading-relaxed">
            <span className="shrink-0" style={{ color: 'var(--danger)' }} aria-hidden="true">✕</span>
            <span className="text-[var(--text-secondary)]">{mistake}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

export default function CoursesPage() {
  const { lang, tl } = useI18n();
  const [activeId, setActiveId] = useState<string | null>(null);

  const handleSelect = useCallback(
    (id: string | null) => {
      setActiveId((prev) => (prev === id ? null : id));
    },
    [],
  );

  const activePoint = activeId
    ? pointsOfSail.find((p) => p.id === activeId) ?? null
    : null;

  return (
    <div className="page-enter">
      {/* Header */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-6 text-center">
        <h1
          className="text-3xl sm:text-4xl font-bold tracking-tight mb-2"
          style={{
            background: 'linear-gradient(135deg, var(--text-primary), var(--accent-cyan))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {tl({
            ru: 'Курсы относительно ветра',
            en: 'Points of Sail',
            pl: 'Kursy względem wiatru',
            es: 'Rumbos respecto al viento',
            fr: 'Les allures',
            de: 'Kurse zum Wind',
            it: 'Le andature',
          })}
        </h1>
        <p className="max-w-xl mx-auto text-sm text-[var(--text-secondary)] mt-3 leading-relaxed">
          {tl({
            ru: 'Нажми на сектор диаграммы или на карточку ниже, чтобы узнать подробности о каждом курсе.',
            en: 'Click a diagram sector or a card below to see the details of each point of sail.',
            pl: 'Kliknij sektor diagramu lub kartę poniżej, aby poznać szczegóły każdego kursu.',
            es: 'Haz clic en un sector del diagrama o en una tarjeta de abajo para ver los detalles de cada rumbo.',
            fr: 'Clique sur un secteur du diagramme ou sur une carte ci-dessous pour voir le détail de chaque allure.',
            de: 'Klicke auf einen Sektor im Diagramm oder auf eine Karte unten, um mehr über jeden Kurs zu erfahren.',
            it: 'Clicca su un settore del diagramma o su una scheda qui sotto per i dettagli di ogni andatura.',
          })}
        </p>
      </section>

      {/* Diagram */}
      <section id="wind" className="max-w-7xl mx-auto px-4 sm:px-6 pb-4 scroll-mt-24">
        <div className="card p-4 sm:p-8 flex flex-col items-center">
          <WindDiagram activeId={activeId} onSelect={handleSelect} lang={lang} />

          {/* Quick info strip below diagram when a sector is active */}
          {activePoint && (
            <div
              className="mt-6 w-full max-w-md text-center rounded-lg px-4 py-3 transition-all duration-300"
              style={{
                background: `${activePoint.color}0d`,
                border: `1px solid ${activePoint.color}22`,
              }}
            >
              <p className="text-base font-bold" style={{ color: tc(activePoint.color) }}>
                {posName(activePoint, lang)}
              </p>
              <p className="text-sm text-[var(--text-secondary)] mt-2">{posSailWork(activePoint, lang)}</p>
              {/* Package 7: the no-go sector links its one glossary article. */}
              {activePoint.id === 'in-irons' && (
                <Link href={NO_GO_GLOSSARY_HREF} className="mt-1 inline-flex min-h-11 items-center text-sm text-[var(--accent-cyan)] underline underline-offset-2"
                  data-testid="courses-no-go-link">{pickLocalized(lang, NO_GO_LINK)}</Link>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Detail cards */}
      <section id="points-of-sail" className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-4 scroll-mt-24">
        <h2 className="text-xl font-semibold mb-5 text-[var(--text-primary)]">
          {tl({
            ru: 'Все курсы',
            en: 'All points of sail',
            pl: 'Wszystkie kursy',
            es: 'Todos los rumbos',
            fr: 'Toutes les allures',
            de: 'Alle Kurse',
            it: 'Tutte le andature',
          })}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pointsOfSail.map((point) => (
            <div key={point.id} className="flex flex-col gap-2">
              <DetailCard
                point={point}
                isActive={activeId === point.id}
                onSelect={() => handleSelect(point.id)}
                lang={lang}
              />
              {/* Package 32: the course's schematic and a frame of the boat on it, the same pair every section shows. */}
              <SubjectVisuals id={point.id} name={posName(point, lang)}
                labels={{ diagram: UI_TERMS.visualDiagram[lang], picture: UI_TERMS.visualOnWater[lang] }} />
            </div>
          ))}
        </div>
      </section>

      {/* Two sails theory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-4">
        <div className="card p-6 sm:p-8">
          <h2 className="text-xl font-semibold mb-2 text-[var(--text-primary)]">
            {tl({
              ru: 'Два паруса, а не один',
              en: 'Two sails, not one',
              pl: 'Dwa żagle, nie jeden',
              es: 'Dos velas, no una',
              fr: 'Deux voiles, pas une seule',
              de: 'Zwei Segel, nicht eins',
              it: 'Due vele, non una',
            })}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-5">
            {tl({
              ru: 'Обычная круизная яхта (слуп) несёт два паруса: грот и стаксель. На диаграмме каждый кораблик показан с обоими: треугольник за мачтой - грот, треугольник перед мачтой - стаксель. На реальной лодке они работают вместе, а шкотов (верёвок управления) - два.',
              en: 'A typical cruising yacht (sloop) carries two sails: mainsail and jib. In the diagram every boat shows both - triangle aft of the mast is the main, triangle forward of the mast is the jib. On a real boat they work together, and there are TWO sheets (control lines).',
              pl: 'Typowy jacht turystyczny (slup) niesie dwa żagle: grot i fok. Na diagramie każda łódka ma oba: trójkąt za masztem to grot, trójkąt przed masztem to fok. Na prawdziwym jachcie pracują razem, a szoty (liny do ich regulacji) są DWA.',
              es: 'Un velero de crucero típico (balandro) lleva dos velas: la mayor y el foque. En el diagrama cada barco lleva las dos: el triángulo a popa del mástil es la mayor y el triángulo a proa del mástil es el foque. En un barco de verdad trabajan juntas, y hay DOS escotas (los cabos que las regulan).',
              fr: 'Un voilier de croisière typique (sloop) porte deux voiles : la grand-voile et le foc. Sur le diagramme, chaque bateau porte les deux : le triangle en arrière du mât est la grand-voile, le triangle en avant du mât est le foc. Sur un vrai bateau, elles travaillent ensemble et il y a DEUX écoutes (les cordages de réglage).',
              de: 'Eine typische Fahrtenyacht (Slup) führt zwei Segel: Großsegel und Fock. Im Diagramm hat jedes Boot beide: Das Dreieck hinter dem Mast ist das Großsegel, das Dreieck vor dem Mast die Fock. Auf einem echten Boot arbeiten sie zusammen, und es gibt ZWEI Schoten (die Leinen zum Trimmen).',
              it: "Un tipico yacht da crociera (sloop) porta due vele: la randa e il fiocco. Nel diagramma ogni barca le mostra entrambe: il triangolo a poppavia dell'albero è la randa, quello a proravia è il fiocco. Su una barca vera lavorano insieme, e le scotte (le cime di regolazione) sono DUE.",
            })}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg p-4 bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
              <div className="text-base font-semibold mb-1 text-[var(--text-primary)]">
                {tl({
                  ru: 'Грот',
                  en: 'Mainsail',
                  pl: 'Grot',
                  es: 'Vela mayor',
                  fr: 'Grand-voile',
                  de: 'Großsegel',
                  it: 'Randa',
                })}
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {tl({
                  ru: 'Большой парус за мачтой. Главный двигатель на всех курсах кроме чистого фордевинда. Управляется гика-шкотом. В сильный ветер рифится (уменьшается) первым.',
                  en: 'Big sail aft of the mast. The main engine on every course except a dead run. Controlled by the mainsheet. In strong wind it gets reefed (reduced) first.',
                  pl: 'Duży żagiel za masztem. Główny napęd na wszystkich kursach oprócz czystego fordewindu. Reguluje się go szotem grota. Przy silnym wietrze refuje się go (zmniejsza) jako pierwszy.',
                  es: 'Vela grande a popa del mástil. Es el motor principal en todos los rumbos salvo la popa cerrada. Se regula con la escota de mayor. Con viento fuerte es la primera que se riza (se reduce).',
                  fr: "Grande voile en arrière du mât. C'est le moteur principal à toutes les allures, sauf au plein vent arrière. Elle se règle avec l'écoute de grand-voile. Par vent fort, c'est elle qu'on réduit en premier (prise de ris).",
                  de: 'Großes Segel hinter dem Mast. Der Hauptantrieb auf allen Kursen außer platt vor dem Wind. Wird mit der Großschot getrimmt. Bei starkem Wind wird es zuerst gerefft (verkleinert).',
                  it: "Vela grande a poppavia dell'albero. È il motore principale in tutte le andature tranne la poppa piena. Si regola con la scotta della randa. Con vento forte è la prima a essere terzarolata (ridotta).",
                })}
              </p>
            </div>
            <div className="rounded-lg p-4 bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
              <div className="text-base font-semibold mb-1 text-[var(--text-primary)]">
                {tl({ ru: 'Стаксель', en: 'Jib', pl: 'Fok', es: 'Foque', fr: 'Foc', de: 'Fock', it: 'Fiocco' })}
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {tl({
                  ru: 'Треугольный парус перед мачтой. Вместе с гротом работает как одно крыло: паруса меняют поток друг друга (эффект щели) и дают дополнительную тягу на острых курсах. У него свой шкот - стаксель-шкот.',
                  en: "Triangular sail forward of the mast. Together with the main it works as one wing: the two sails change each other's airflow (slot effect) and add drive on close courses. It has its own sheet - the jib sheet.",
                  pl: 'Trójkątny żagiel przed masztem. Razem z grotem pracuje jak jedno skrzydło: żagle zmieniają sobie nawzajem przepływ (efekt szczeliny) i dają dodatkowy ciąg na ostrych kursach. Ma własny szot - szot foka.',
                  es: 'Vela triangular a proa del mástil. Junto con la mayor funciona como una sola ala: cada vela modifica el flujo de la otra (efecto ranura) y juntas dan más empuje en los rumbos de ceñida. Tiene su propia escota: la escota del foque.',
                  fr: "Voile triangulaire en avant du mât. Avec la grand-voile, il forme une seule aile : chaque voile modifie l'écoulement de l'autre (effet de fente), ce qui donne plus de puissance aux allures de près. Il a sa propre écoute : l'écoute de foc.",
                  de: 'Dreieckiges Segel vor dem Mast. Zusammen mit dem Großsegel wirkt es wie ein einziger Flügel: Die Segel verändern gegenseitig ihre Strömung (Spalteffekt) und bringen zusätzlichen Vortrieb auf Am-Wind-Kursen. Hat eine eigene Schot: die Fockschot.',
                  it: "Vela triangolare a proravia dell'albero. Insieme alla randa lavora come un'unica ala: ogni vela modifica il flusso dell'altra (effetto fessura) e insieme danno più spinta nelle andature strette. Ha la sua scotta: la scotta del fiocco.",
                })}
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-lg p-4 bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
            <div className="text-base font-semibold mb-1 text-[var(--text-primary)]">
              {tl({
                ru: 'Эффект щели',
                en: 'Slot effect',
                pl: 'Efekt szczeliny',
                es: 'Efecto ranura',
                fr: 'Effet de fente',
                de: 'Spalteffekt',
                it: 'Effetto fessura',
              })}
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {tl({
                ru: "Грот и стаксель взаимно меняют направление потока и распределение давления. Согласуй их трим: слишком закрытый промежуток между парусами ухудшает работу. Это взаимодействие двух крыльев, а не просто ускорение воздуха в узкой щели.",
                en: "The main and jib change each other's airflow and pressure distribution. Trim them together: an overly closed slot can reduce performance. This is interaction between two wings, rather than simply air accelerating through a narrow gap.",
                pl: "Grot i fok wzajemnie zmieniają przepływ powietrza i rozkład ciśnienia. Trymuj je razem: nadmiernie zamknięta szczelina pogarsza pracę żagli. To współpraca dwóch skrzydeł, a nie samo przyspieszanie powietrza w szczelinie.",
                "es": "Mayor y foque modifican mutuamente el flujo y la presión. Ajusta ambas velas: cerrar demasiado el espacio puede reducir el rendimiento. Son dos alas que interactúan, no solo aire acelerado en un hueco.",
                "fr": "Grand-voile et foc modifient mutuellement le flux et la pression. Règle les deux voiles ensemble : un couloir trop fermé peut nuire au rendement. Deux profils interagissent, au-delà d'une simple accélération dans un passage étroit.",
                "de": "Groß und Fock beeinflussen gegenseitig Strömung und Druckverteilung. Trimme beide zusammen: Ein zu enger Spalt kann Leistung kosten. Zwei Flügel wirken zusammen; es geht nicht nur um beschleunigte Luft im Spalt.",
                "it": "Randa e fiocco modificano reciprocamente flusso e pressione. Regolali insieme: uno spazio troppo chiuso può ridurre il rendimento. Interagiscono due ali, non si tratta solo di aria accelerata in una fessura.",
              })}
            </p>
          </div>

          <div className="mt-5">
            <h3 className="text-base font-semibold mb-2 text-[var(--text-primary)]">
              {tl({
                ru: 'А что ещё бывает?',
                en: 'What else is there?',
                pl: 'A co jeszcze?',
                es: '¿Qué más hay?',
                fr: "Quoi d'autre ?",
                de: 'Was gibt es noch?',
                it: "Cos'altro c'è?",
              })}
            </h3>
            <div className="space-y-2 text-sm text-[var(--text-secondary)] leading-relaxed">
              <p>
                <span className="font-semibold text-[var(--text-primary)]">{tl({
                  ru: 'Генуя',
                  en: 'Genoa',
                  pl: 'Genua',
                  es: 'Génova',
                  fr: 'Génois',
                  de: 'Genua',
                  it: 'Genoa',
                })} </span>
                {tl({
                  ru: '- большой стаксель, чей задний край заходит за мачту. Даёт заметно больше тяги на бейдевинде и галфвинде, но сложнее в работе при поворотах.',
                  en: '- a large jib whose trailing edge overlaps the mast. Gives noticeably more drive on close-hauled and beam reach, but is harder to handle through tacks.',
                  pl: '- duży fok, którego lik tylny zachodzi za maszt. Daje wyraźnie więcej ciągu na bajdewindzie i półwietrze, ale trudniej się nim pracuje przy zwrotach.',
                  es: '- un foque grande cuya baluma sobrepasa el mástil. Da bastante más empuje en ceñida y al través, pero es más difícil de manejar en las viradas.',
                  fr: '- un grand foc dont la chute recouvre le mât. Il donne nettement plus de puissance au près et au travers, mais il est plus difficile à manœuvrer dans les virements.',
                  de: '- eine große Fock, deren Achterliek den Mast überlappt. Bringt spürbar mehr Vortrieb hoch am Wind und bei halbem Wind, ist aber bei Wenden schwerer zu handhaben.',
                  it: "- un fiocco grande la cui balumina supera l'albero. Dà molta più spinta di bolina e al traverso, ma è più difficile da gestire nelle virate.",
                })}
              </p>
              <p>
                <span className="font-semibold text-[var(--text-primary)]">{tl({
                  ru: 'Геннакер',
                  en: 'Gennaker',
                  pl: 'Gennaker',
                  es: 'Gennaker',
                  fr: 'Gennaker',
                  de: 'Gennaker',
                  it: 'Gennaker',
                })} </span>
                {tl({
                  ru: '- асимметричный лёгкий парус для попутных курсов (бакштаг, фордевинд). Ставится вместо стакселя, надувается как шар. Проще спинакера, не требует спинакер-гика.',
                  en: '- asymmetric light sail for downwind courses (broad reach, running). Set in place of the jib, inflates like a balloon. Simpler than a spinnaker, no spinnaker pole needed.',
                  pl: '- asymetryczny lekki żagiel na kursy pełne (baksztag, fordewind). Stawia się go zamiast foka i wypełnia się jak balon. Prostszy od spinakera, nie wymaga spinakerbomu.',
                  es: '- vela ligera asimétrica para rumbos portantes (largo, popa). Se iza en lugar del foque y se hincha como un globo. Más sencilla que el spinnaker, no necesita tangón.',
                  fr: "- voile légère asymétrique pour les allures portantes (grand largue, vent arrière). Elle s'établit à la place du foc et se gonfle comme un ballon. Plus simple qu'un spi, elle se passe de tangon.",
                  de: '- asymmetrisches Leichtwindsegel für raume Kurse (raumer Wind, vor dem Wind). Wird statt der Fock gesetzt und bläht sich wie ein Ballon. Einfacher als ein Spinnaker, ohne Spinnakerbaum.',
                  it: '- vela leggera asimmetrica per le andature portanti (lasco, poppa). Si issa al posto del fiocco e si gonfia come un pallone. Più semplice dello spinnaker, non serve il tangone.',
                })}
              </p>
              <p>
                <span className="font-semibold text-[var(--text-primary)]">{tl({
                  ru: 'Спинакер',
                  en: 'Spinnaker',
                  pl: 'Spinaker',
                  es: 'Spinnaker',
                  fr: 'Spinnaker',
                  de: 'Spinnaker',
                  it: 'Spinnaker',
                })} </span>
                {tl({
                  ru: "- симметричный объёмный парус для полных курсов, включая бакштаг и фордевинд. Рабочий угол зависит от кроя и ветра. Обычно используется со спинакер-гиком.",
                  en: "- a symmetric full sail for downwind courses, including broad reaching and running. Its working angles depend on the cut and wind strength. Normally flown with a spinnaker pole.",
                  pl: "- symetryczny pełny żagiel na kursy pełne, w tym baksztag i fordewind. Zakres kątów zależy od kroju i siły wiatru. Zwykle wymaga spinakerbomu.",
                  "es": '- vela simétrica para rumbos portantes, incluidos largos y popa. Los ángulos dependen del corte y del viento. Normalmente se usa con tangón.',
                  "fr": "- voile symétrique pour les allures portantes, du grand largue au vent arrière selon sa coupe et le vent. Elle utilise généralement un tangon.",
                  "de": "- ein symmetrisches Segel für raume Kurse und Vorwind. Der Einsatzbereich hängt von Schnitt und Windstärke ab. Meist wird ein Spinnakerbaum verwendet.",
                  "it": "- vela simmetrica per le andature portanti, dal lasco alla poppa secondo taglio e vento. Normalmente richiede un tangone.",
                })}
              </p>
              <p className="text-[var(--text-muted)] pt-1">
                {tl({
                  ru: 'В симуляторе показаны только грот + стаксель - базовая конфигурация слупа. Остальные паруса - для продвинутых гонок.',
                  en: 'The simulator shows only main + jib - the basic sloop configuration. The other sails belong to advanced racing.',
                  pl: 'W symulatorze są tylko grot i fok - podstawowy zestaw żagli slupa. Pozostałe żagle to już zaawansowane regaty.',
                  es: 'El simulador solo muestra mayor + foque, la configuración básica del balandro. Las demás velas son para regatas avanzadas.',
                  fr: 'Le simulateur ne montre que grand-voile + foc, la configuration de base du sloop. Les autres voiles relèvent de la régate avancée.',
                  de: 'Der Simulator zeigt nur Großsegel + Fock, die Grundbesegelung einer Slup. Die anderen Segel gehören ins fortgeschrittene Regattasegeln.',
                  it: 'Il simulatore mostra solo randa + fiocco, la configurazione base dello sloop. Le altre vele sono per le regate avanzate.',
                })}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Turns: the helmsman's and the trimmer's side. Crew choreography lives in /checklist. */}
      <section id="turns" className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-16 scroll-mt-24">
        <div className="card p-6 sm:p-8">
          <h2 className="text-xl font-semibold mb-2 text-[var(--text-primary)]">
            {tl({
              ru: 'Повороты: оверштаг и фордевинд',
              en: 'Turns: tacking and jibing',
              pl: 'Zwroty: przez sztag i przez rufę',
              es: 'Virada por avante y trasluchada',
              fr: 'Virer de bord et empanner',
              de: 'Wende und Halse',
              it: 'Virare e strambare',
            })}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-2">
            {tl({
              ru: 'Поворот глазами рулевого и шкотового: команды, числа и порядок действий. Что в это время делает остальной экипаж и когда пригибаться, собрано в чек-листе.',
              en: "The turn from the helmsman's and the trimmer's side: calls, numbers and the order of actions. What the rest of the crew does meanwhile, and when to duck, is in the checklist.",
              pl: 'Zwrot oczami sternika i szotowego: komendy, liczby i kolejność działań. Co w tym czasie robi reszta załogi i kiedy się schylić, znajdziesz na liście kontrolnej.',
              es: 'La maniobra vista por el timonel y el trimmer: órdenes, números y secuencia de acciones. Qué hace mientras tanto el resto de la tripulación, y cuándo agacharse, está en la checklist.',
              fr: "La manœuvre vue par le barreur et le régleur : ordres, chiffres et enchaînement des actions. Ce que fait le reste de l'équipage pendant ce temps, et quand baisser la tête, se trouve dans la check-list.",
              de: 'Das Manöver aus Sicht von Rudergänger und Trimmer: Kommandos, Zahlen und Reihenfolge. Was die übrige Crew dabei tut und wann man den Kopf einzieht, steht in der Checkliste.',
              it: "La manovra vista dal timoniere e dal trimmer: comandi, numeri e ordine delle azioni. Cosa fa intanto il resto dell'equipaggio, e quando abbassare la testa, è nella checklist.",
            })}
          </p>
          <Link
            href="/checklist#maneuvers"
            className="inline-block text-sm underline mb-5"
            style={{ color: 'var(--accent-cyan)' }}
          >
            {tl({
              ru: 'Что делает экипаж: чек-лист',
              en: 'What the crew does: the checklist',
              pl: 'Co robi załoga: lista kontrolna',
              es: 'Qué hace la tripulación: la checklist',
              fr: "Ce que fait l'équipage : la check-list",
              de: 'Was die Crew tut: die Checkliste',
              it: "Cosa fa l'equipaggio: la checklist",
            })}{' '}
            →
          </Link>

          <div className="rounded-lg p-4 mb-5 bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
            <div className="text-base font-semibold mb-1 text-[var(--text-primary)]">
              {tl({
                ru: 'Румпель и штурвал',
                en: 'Tiller and wheel',
                pl: 'Rumpel i koło sterowe',
                es: 'Caña y rueda',
                fr: 'Barre franche et barre à roue',
                de: 'Pinne und Rad',
                it: 'Barra e ruota',
              })}
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {tl({
                ru: 'Рулевой сидит на наветренном борту. Румпель от себя - лодка приводится, на себя - уваливается: нос всегда уходит в сторону, противоположную румпелю. Штурвал крутят как руль машины: куда повернул, туда пошел нос.',
                en: 'The helmsman sits on the windward side. Push the tiller away from you and the boat luffs up; pull it towards you and it bears away: the bow always goes the opposite way to the tiller. A wheel turns like a car steering wheel: the bow goes the way you turn it.',
                pl: 'Sternik siedzi na nawietrznej burcie. Rumpel od siebie - jacht ostrzy, do siebie - odpada: dziób zawsze idzie w stronę przeciwną do rumpla. Kołem sterowym kręci się jak kierownicą w samochodzie: w którą stronę kręcisz, w tę idzie dziób.',
                es: 'El timonel se sienta a barlovento. Caña hacia fuera y el barco orza; caña hacia ti y el barco arriba: la proa siempre va al lado contrario de la caña. La rueda se gira como el volante de un coche: la proa va hacia donde giras.',
                fr: "Le barreur est assis au vent. Barre poussée, le bateau lofe ; barre tirée vers soi, il abat : l'étrave part toujours du côté opposé à la barre. Une barre à roue se tourne comme un volant : l'étrave va du côté où tu tournes.",
                de: 'Der Rudergänger sitzt in Luv. Pinne von sich weg: Das Boot luvt an. Pinne zu sich heran: Es fällt ab. Der Bug geht immer zur Gegenseite der Pinne. Ein Rad dreht man wie ein Autolenkrad: Der Bug geht dorthin, wohin du drehst.',
                it: "Il timoniere siede sopravvento. Barra spinta lontano da te e la barca orza; barra verso di te e poggia: la prua va sempre dalla parte opposta alla barra. La ruota si gira come il volante di un'auto: la prua va dove giri.",
              })}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {TURNS.map((m) => (
              <TurnCard key={m.id} maneuver={m} />
            ))}
          </div>

          <p className="text-xs text-[var(--text-muted)] mt-4">
            {tl({
              ru: 'По книге: Роберт Дас, Эрик фон Краузе, «Маневры под парусами».',
              en: `Based on: ${manoeuvres.title}.`,
              pl: `Na podstawie: ${manoeuvres.title}.`,
              es: `Basado en: ${manoeuvres.title}.`,
              fr: `D'après : ${manoeuvres.title}.`,
              de: `Nach: ${manoeuvres.title}.`,
              it: `Basato su: ${manoeuvres.title}.`,
            })}
          </p>
        </div>
      </section>

      <ContentFooterNav page="/courses" />
    </div>
  );
}
