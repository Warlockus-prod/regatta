import { useMemo } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import {
  BASICS_RADAR as RADAR,
  RADAR_GEOMETRY as GEO,
  hullPath,
  sailShapes,
} from '../../../src/lib/basics-radar';
import { pointsOfSail } from '../data';
import { NO_GO_HALF_DEG, type Tack } from './logic';

// The offline Basics scene: the site's "Learn to steer" radar (src/app/simulator,
// a canvas) drawn with react-native-svg from the same palette and geometry
// (src/lib/basics-radar.ts). It is a still picture of that canvas: no wave,
// wind or wake animation, the luffing sails are one frame of the flutter.
//
// Only the label sizes differ: the canvas scales them with its width (2% of it),
// which is 7 px on a phone, so here they keep a readable minimum.

const CARDINALS = [
  { deg: 90, label: 'E' },
  { deg: 180, label: 'S' },
  { deg: 270, label: 'W' },
] as const;

/** Point at `r` on compass bearing `deg` (0 = up, clockwise) from the centre. */
function polar(r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: r * Math.sin(rad), y: -r * Math.cos(rad) };
}

/** A wedge from the centre between two bearings, clockwise from `from` to `to`. */
function wedge(r: number, from: number, to: number) {
  const a = polar(r, from);
  const b = polar(r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M0 0 L${a.x} ${a.y} A${r} ${r} 0 ${large} 1 ${b.x} ${b.y} Z`;
}

const alpha = (hex: string) => parseInt(hex, 16) / 255;

export interface BasicsRadarProps {
  size: number;
  /** Boat heading, compass degrees; the wind always blows from 0. */
  heading: number;
  /** Angle between the bow and the wind, 0..180. */
  twa: number;
  tack: Tack;
  /** Sail angle off the centreline, degrees. */
  sailDeg: number;
  /** Speed potential 0..1: sail colour, wake length. */
  speed: number;
  /** Colour of the current point of sail, for the wind-angle arc. */
  courseColor: string;
  windLabel: string;
}

export function BasicsRadar({ size: w, heading, twa, tack, sailDeg, speed, courseColor, windLabel }: BasicsRadarProps) {
  const c = w / 2;
  const ringR = w * GEO.ring;
  const boatLen = w * GEO.boatLength;
  const boatWid = w * GEO.boatWidth;
  const luffing = twa <= NO_GO_HALF_DEG;

  // Static parts of the picture, rebuilt only when the scene size changes.
  const still = useMemo(() => {
    const waves: string[] = [];
    for (let i = 0; i < 8; i++) {
      const yOff = (w / 8) * i + 20;
      let d = '';
      for (let x = 0; x <= w; x += 4) {
        const y = yOff + Math.sin(x / 60 + i * 0.7) * 6 + Math.sin(x / 30 + i) * 3;
        d += `${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`;
      }
      waves.push(d);
    }
    let major = '';
    let minor = '';
    for (let deg = 0; deg < 360; deg += 10) {
      const isMajor = deg % 30 === 0;
      const a = polar(w * (isMajor ? GEO.tickMajorInner : GEO.tickMinorInner), deg);
      const b = polar(ringR, deg);
      const seg = `M${a.x} ${a.y} L${b.x} ${b.y}`;
      if (isMajor) major += seg;
      else minor += seg;
    }
    const noGoR = w * GEO.noGo;
    const e1 = polar(noGoR, -NO_GO_HALF_DEG);
    const e2 = polar(noGoR, NO_GO_HALF_DEG);
    const sectors = pointsOfSail
      .filter((p) => p.id !== 'in-irons')
      .flatMap((p) => [
        { key: `${p.id}-r`, color: p.color, d: wedge(w * GEO.sectors, p.angleMin, p.angleMax) },
        { key: `${p.id}-l`, color: p.color, d: wedge(w * GEO.sectors, -p.angleMax, -p.angleMin) },
      ]);
    // The wind arrow runs from the wind's side toward the boat.
    const from = polar(w * GEO.windFrom, 0);
    const tip = polar(w * (GEO.windFrom - GEO.windLength), 0);
    const head = w * GEO.windHead;
    const ang = Math.atan2(tip.y - from.y, tip.x - from.x);
    const windHead =
      `M${tip.x} ${tip.y}` +
      `L${tip.x - Math.cos(ang - 0.4) * head} ${tip.y - Math.sin(ang - 0.4) * head}` +
      `L${tip.x - Math.cos(ang + 0.4) * head} ${tip.y - Math.sin(ang + 0.4) * head}Z`;
    return {
      waves,
      major,
      minor,
      noGo: wedge(noGoR, -NO_GO_HALF_DEG, NO_GO_HALF_DEG),
      noGoEdges: `M0 0 L${e1.x} ${e1.y} M0 0 L${e2.x} ${e2.y}`,
      sectors,
      windFrom: from,
      windTip: tip,
      windHead,
      windLabelAt: polar(w * (GEO.windFrom + GEO.windLabelGap), 0),
      hullShadow: hullPath(boatLen, boatWid, GEO.shadowOffsetPx, GEO.shadowOffsetPx),
      hull: hullPath(boatLen, boatWid),
      deck: hullPath(boatLen * GEO.deckLength, boatWid * GEO.deckWidth, 0, boatLen * GEO.deckShift),
    };
  }, [w, ringR, boatLen, boatWid]);

  const rig = sailShapes(boatLen, boatWid, sailDeg, tack === 'port' ? 1 : -1);
  const mastY = rig.mast;
  const jibTack = boatLen * GEO.jibTack;
  const mainFoot = rig.main.foot[1];
  const q = (from: readonly [number, number], curve: readonly number[]) => `M${from[0]} ${from[1]} Q${curve.join(' ')}`;

  // Wind-angle arc from the wind (0) to the bow, the short way round.
  const signed = heading > 180 ? heading - 360 : heading;
  const arcR = w * GEO.angleArc;
  const arcEnd = polar(arcR, signed);
  const arcLabel = polar(arcR + 12, signed / 2);
  const arcFont = Math.max(12, w * 0.022);

  const wakeLen = w * GEO.wakeLength * speed;
  const wakeAlpha = Math.min(0.3, speed * 0.3);

  const cardinalFont = Math.max(10, w * 0.02);
  const windFont = Math.max(11, w * 0.02);

  return (
    <Svg width={w} height={w}>
      <Defs>
        <RadialGradient id="basics-sea" cx={c} cy={c} r={w * 0.7} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={RADAR.waterCentre} />
          <Stop offset="1" stopColor={RADAR.waterEdge} />
        </RadialGradient>
        <LinearGradient id="basics-wind" x1={0} y1={still.windFrom.y} x2={0} y2={still.windTip.y} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={`rgb(${RADAR.windRgb})`} stopOpacity={0.7} />
          <Stop offset="1" stopColor={`rgb(${RADAR.windRgb})`} stopOpacity={0.3} />
        </LinearGradient>
        <LinearGradient id="basics-hull" x1={-boatWid} y1={0} x2={boatWid} y2={0} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={RADAR.hullDark} />
          <Stop offset="0.5" stopColor={RADAR.hullLight} />
          <Stop offset="1" stopColor={RADAR.hullDark} />
        </LinearGradient>
        <LinearGradient id="basics-jib" x1={0} y1={jibTack} x2={rig.jib.curve[0]} y2={rig.jib.curve[1]} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={`rgb(${RADAR.sailLightRgb})`} stopOpacity={0.5 + speed * 0.3} />
          <Stop offset="1" stopColor={`rgb(${RADAR.sailDarkRgb})`} stopOpacity={0.3 + speed * 0.3} />
        </LinearGradient>
        <LinearGradient id="basics-main" x1={0} y1={mastY} x2={rig.main.belly} y2={(mastY + mainFoot) / 2} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={`rgb(${RADAR.sailLightRgb})`} stopOpacity={0.55 + speed * 0.3} />
          <Stop offset="1" stopColor={`rgb(${RADAR.sailDarkRgb})`} stopOpacity={0.35 + speed * 0.2} />
        </LinearGradient>
      </Defs>

      {/* water */}
      <Rect x={0} y={0} width={w} height={w} fill="url(#basics-sea)" />
      {still.waves.map((d, i) => (
        <Path key={i} d={d} stroke={RADAR.waveLine} strokeWidth={1} fill="none" />
      ))}

      <G transform={`translate(${c} ${c})`}>
        {/* no-go wedge around the wind */}
        <Path testID="basics-no-go" d={still.noGo} fill={RADAR.noGoFill} />
        <Path d={still.noGoEdges} stroke={RADAR.noGoEdge} strokeWidth={1} strokeDasharray="6,6" />
        {/* point-of-sail sectors, both sides */}
        {still.sectors.map((s) => (
          <Path key={s.key} d={s.d} fill={s.color} fillOpacity={alpha(RADAR.sectorAlphaHex)} />
        ))}
        {/* compass ring, ticks every 10 degrees, cardinals (the wind label stands at N) */}
        <Circle cx={0} cy={0} r={ringR} stroke={RADAR.ring} strokeWidth={1} fill="none" />
        <Path d={still.minor} stroke={RADAR.tickMinor} strokeWidth={0.5} />
        <Path d={still.major} stroke={RADAR.tickMajor} strokeWidth={1.5} />
        {CARDINALS.map((k) => {
          const p = polar(w * GEO.cardinals, k.deg);
          return (
            <SvgText key={k.label} x={p.x} y={p.y + cardinalFont * 0.35} fill={RADAR.cardinal} fontSize={cardinalFont} fontWeight="700" textAnchor="middle">
              {k.label}
            </SvgText>
          );
        })}
        {/* wind arrow from the top */}
        <Path d={`M${still.windFrom.x} ${still.windFrom.y} L${still.windTip.x} ${still.windTip.y}`} stroke="url(#basics-wind)" strokeWidth={2.5} />
        <Path d={still.windHead} fill={`rgb(${RADAR.windRgb})`} fillOpacity={0.8} />
        <SvgText x={still.windLabelAt.x} y={still.windLabelAt.y} fill={`rgb(${RADAR.windRgb})`} fillOpacity={0.6} fontSize={windFont} fontWeight="700" textAnchor="middle">
          {windLabel}
        </SvgText>
      </G>

      {/* the boat, bow up, turned to its heading */}
      <G testID="basics-boat" transform={`translate(${c} ${c}) rotate(${heading})`}>
        {speed > 0.06 && (
          <Path
            d={`M0 ${w * GEO.wakeFrom} L${-wakeLen * 0.5} ${w * GEO.wakeFrom + wakeLen} M0 ${w * GEO.wakeFrom} L${wakeLen * 0.5} ${w * GEO.wakeFrom + wakeLen}`}
            stroke={`rgb(${RADAR.wakeRgb})`}
            strokeOpacity={wakeAlpha}
            strokeWidth={1}
          />
        )}
        <Path d={still.hullShadow} fill={RADAR.hullShadow} />
        <Path d={still.hull} fill="url(#basics-hull)" stroke={RADAR.hullOutline} strokeWidth={1.2} />
        <Path d={still.deck} fill={RADAR.deck} />
        <Ellipse
          cx={0}
          cy={boatLen * GEO.cockpit}
          rx={boatWid * GEO.cockpitHalfWidth}
          ry={boatLen * GEO.cockpitHalfLength}
          fill={RADAR.cockpit}
          stroke={RADAR.cockpitEdge}
          strokeWidth={0.5}
        />
        {luffing ? (
          <G testID="basics-sails-luffing">
            <Path d={`M0 ${mastY} Q4 ${(mastY + jibTack) / 2} 0 ${jibTack}`} stroke={RADAR.sailLuffing} strokeWidth={0.8} fill="none" />
            <Path d={`M0 ${mastY} Q5 ${(mastY + mainFoot) / 2} 0 ${mainFoot}`} stroke={RADAR.sailLuffing} strokeWidth={0.8} fill="none" />
            <Path d={`M0 ${mastY} L2.5 ${mainFoot}`} stroke={RADAR.spar} strokeWidth={2.5} />
          </G>
        ) : (
          <G testID="basics-sails">
            <Path d={q(rig.jib.from, rig.jib.curve)} fill="url(#basics-jib)" stroke={RADAR.sailEdge} strokeWidth={0.8} />
            <Path
              d={`${q(rig.main.from, rig.main.leech)} L${rig.main.foot[0]} ${rig.main.foot[1]} Z`}
              fill="url(#basics-main)"
              stroke={RADAR.sailEdge}
              strokeWidth={0.8}
            />
            <Path d={rig.main.battens.map((b) => `M0 ${b.y} L${b.x} ${b.y}`).join('')} stroke={RADAR.batten} strokeWidth={0.5} />
            <Path testID="basics-boom" d={`M${rig.boom.from[0]} ${rig.boom.from[1]} L${rig.boom.to[0]} ${rig.boom.to[1]}`} stroke={RADAR.spar} strokeWidth={2.5} />
          </G>
        )}
        <Circle cx={0} cy={mastY} r={w * GEO.mastRadius} fill={RADAR.spar} />
        <Path d={`M0 ${mastY} L0 ${jibTack}`} stroke={RADAR.forestay} strokeWidth={0.7} />
        <Path d={`M0 ${mastY} L0 ${boatLen * GEO.mainFoot}`} stroke={RADAR.backstay} strokeWidth={0.5} />
        <Circle cx={0} cy={boatLen * GEO.bowDot} r={GEO.bowDotPx} fill={RADAR.bow} fillOpacity={0.6} />
        {/* heading line to the rim */}
        <Path d={`M0 ${boatLen * GEO.headingFrom} L0 ${-ringR}`} stroke={RADAR.headingLine} strokeWidth={1} strokeDasharray="4,8" />
      </G>

      {/* angle between the wind and the bow */}
      <G transform={`translate(${c} ${c})`}>
        {Math.abs(signed) >= 0.5 && (
          <Path
            d={`M0 ${-arcR} A${arcR} ${arcR} 0 0 ${signed >= 0 ? 1 : 0} ${arcEnd.x} ${arcEnd.y}`}
            stroke={courseColor}
            strokeOpacity={alpha(RADAR.arcAlphaHex)}
            strokeWidth={2}
            fill="none"
          />
        )}
        <SvgText x={arcLabel.x} y={arcLabel.y + arcFont * 0.35} fill={courseColor} fontSize={arcFont} fontWeight="700" textAnchor="middle">
          {`${Math.round(twa)}°`}
        </SvgText>
      </G>
    </Svg>
  );
}
