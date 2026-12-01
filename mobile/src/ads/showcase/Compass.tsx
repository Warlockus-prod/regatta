import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { colors } from '../../design-system/tokens';

/**
 * Compass rose with the wind arrow. `fromDeg` is where the wind comes from; the arrow
 * points where it blows, as on a wind chart. `letters` are N, E, S, W in the app language.
 */
export function Compass({ fromDeg, letters, size = 128 }: { fromDeg: number | null; letters: readonly string[]; size?: number }) {
  const c = 64;
  const ticks = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <Svg width={size} height={size} viewBox="0 0 128 128" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={c} cy={c} r={60} fill={colors.waterLight} />
      <Circle cx={c} cy={c} r={44} fill={colors.bgCard} stroke={colors.borderCyanSoft} strokeWidth={1} />
      {ticks.map((deg) => {
        const long = deg % 90 === 0;
        const rad = (deg * Math.PI) / 180;
        const r1 = long ? 46 : 50;
        return (
          <Line
            key={deg}
            x1={c + Math.sin(rad) * r1}
            y1={c - Math.cos(rad) * r1}
            x2={c + Math.sin(rad) * 56}
            y2={c - Math.cos(rad) * 56}
            stroke={colors.textPrimary}
            strokeOpacity={long ? 0.5 : 0.22}
            strokeWidth={long ? 1.5 : 1}
          />
        );
      })}
      {letters.map((letter, i) => {
        const rad = (i * 90 * Math.PI) / 180;
        return (
          <SvgText
            key={letter + i}
            x={c + Math.sin(rad) * 35}
            y={c - Math.cos(rad) * 35 + 4}
            fontSize={11}
            fontWeight="600"
            fill={colors.textSecondary}
            textAnchor="middle"
          >
            {letter}
          </SvgText>
        );
      })}
      {fromDeg === null ? null : (
        <G rotation={fromDeg + 180} origin={`${c}, ${c}`}>
          <Line x1={c} y1={c + 26} x2={c} y2={c - 18} stroke={colors.windColor} strokeWidth={3} strokeLinecap="round" />
          <Path d={`M${c} ${c - 30} L${c - 8} ${c - 14} L${c + 8} ${c - 14} Z`} fill={colors.windColor} />
          <Circle cx={c} cy={c + 26} r={3.5} fill={colors.windColor} />
        </G>
      )}
    </Svg>
  );
}
