import { useEffect, useMemo, useRef } from 'react';
import { Animated, AppState, Easing, Image, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { partVisuals, type PartDrawingView } from '../../../src/data/anatomy-visuals';
import { PART_DRAWINGS } from '../../../src/data/anatomy-visuals.generated';
import type { AnatomyPart } from '../data';
import { Text } from '../design-system/components/Text';
import { motion, spacing } from '../design-system/tokens';
import { DRAWING_MARK, DRAWING_PAPER, DRAWING_TILE_BORDER } from './PartVisuals';
import { PART_DRAWING_ASSETS } from './part-visuals.generated';

// The offline anatomy screen's yacht: the same two drawings every part card marks its
// part on (src/data/anatomy-visuals.ts, the Blender scene), with a dot for each part on
// the drawing its card uses. Deck parts sit on the plan, the rest on the profile.

const VIEWS: readonly PartDrawingView[] = ['side', 'top'];
const GAP = spacing.sm;
/** Every dot is a 44 pt button; where buttons overlap, the tap goes to the nearest dot. */
const HIT = 44;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface Spot {
  id: string;
  x: number;
  y: number;
}

/** Height and widths of the two drawings side by side in `width`, no taller than `maxHeight`. */
export function hotspotLayout(width: number, maxHeight: number) {
  const ratios = VIEWS.map((v) => PART_DRAWINGS[v].width / PART_DRAWINGS[v].height);
  const height = Math.min(maxHeight, (width - GAP) / ratios.reduce((a, b) => a + b, 0));
  return { height, widths: ratios.map((r) => r * height) };
}

/** The part whose dot is nearest to (x, y) on one drawing. */
export function nearestSpot(spots: readonly Spot[], x: number, y: number): Spot | null {
  let best: Spot | null = null;
  let bestD = Infinity;
  for (const s of spots) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      best = s;
      bestD = d;
    }
  }
  return best;
}

export interface YachtHotspotsProps {
  width: number;
  maxHeight: number;
  parts: readonly AnatomyPart[];
  activeId: string | null;
  onSelect: (id: string) => void;
  pickName: (part: AnatomyPart) => string;
  /** Captions under the drawings, in the reader's language. */
  labels: Record<PartDrawingView, string>;
}

export function YachtHotspots({ width, maxHeight, parts, activeId, onSelect, pickName, labels }: YachtHotspotsProps) {
  const { height, widths } = hotspotLayout(width, maxHeight);
  const byView = useMemo(() => {
    const out: Record<PartDrawingView, (Spot & { part: AnatomyPart })[]> = { side: [], top: [] };
    VIEWS.forEach((view, i) => {
      const w = widths[i]!;
      for (const part of parts) {
        const v = partVisuals(part.id);
        if (!v || v.drawing.view !== view) continue;
        out[view].push({ id: part.id, part, x: v.drawing.x * w, y: v.drawing.y * height });
      }
    });
    return out;
  }, [parts, widths, height]);

  const pulse = usePulse();
  const pulseRadius = pulse.interpolate({ inputRange: [0, 1], outputRange: [7, 12] });
  const pulseOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.05] });

  return (
    <View style={[styles.row, { width }]} testID="yacht-hotspots">
      {VIEWS.map((view, i) => {
        const w = widths[i]!;
        const spots = byView[view];
        return (
          <View key={view} style={{ width: w }}>
            <View style={[styles.tile, { width: w, height }]} testID={`yacht-drawing-${view}`}>
              <Image
                source={PART_DRAWING_ASSETS[view]}
                style={[styles.drawing, { width: w, height }]}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
              />
              {spots.map((s) => {
                const active = s.id === activeId;
                const left = s.x - HIT / 2;
                const top = s.y - HIT / 2;
                const press = (e: GestureResponderEvent) => {
                  const { locationX, locationY } = e?.nativeEvent ?? {};
                  if (typeof locationX !== 'number' || typeof locationY !== 'number') return onSelect(s.id);
                  onSelect(nearestSpot(spots, left + locationX, top + locationY)?.id ?? s.id);
                };
                return (
                  <Pressable
                    key={s.id}
                    testID={`yacht-spot-${s.id}`}
                    onPress={press}
                    accessibilityRole="button"
                    accessibilityLabel={pickName(s.part)}
                    accessibilityState={{ selected: active }}
                    style={[styles.hit, { left, top }]}
                  >
                    <Svg width={HIT} height={HIT} pointerEvents="none">
                      {!active ? (
                        <AnimatedCircle cx={HIT / 2} cy={HIT / 2} r={pulseRadius} fill={DRAWING_MARK} fillOpacity={pulseOpacity} />
                      ) : null}
                      <Circle
                        cx={HIT / 2}
                        cy={HIT / 2}
                        r={active ? 9 : 6}
                        fill={active ? DRAWING_MARK : DRAWING_PAPER}
                        stroke={DRAWING_MARK}
                        strokeWidth={active ? 2 : 1.5}
                      />
                      <Circle cx={HIT / 2} cy={HIT / 2} r={active ? 3.5 : 2.5} fill={active ? DRAWING_PAPER : DRAWING_MARK} />
                    </Svg>
                  </Pressable>
                );
              })}
            </View>
            <Text variant="muted" style={styles.caption}>{labels[view]}</Text>
          </View>
        );
      })}
    </View>
  );
}

/** The dots' pulse. It animates SVG attributes, so it runs on the JS driver; it pauses in the background. */
function usePulse() {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const step = (toValue: number) =>
      Animated.timing(pulse, { toValue, duration: motion.pulse, easing: Easing.inOut(Easing.ease), useNativeDriver: false });
    let loop: Animated.CompositeAnimation | null = null;
    const start = () => {
      if (loop) return;
      loop = Animated.loop(Animated.sequence([step(1), step(0)]));
      loop.start();
    };
    const stop = () => {
      loop?.stop();
      loop = null;
    };
    if (AppState.currentState === 'active') start();
    const sub = AppState.addEventListener('change', (next) => (next === 'active' ? start() : stop()));
    return () => {
      stop();
      sub.remove();
    };
  }, [pulse]);
  return pulse;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: GAP,
    alignSelf: 'center',
  },
  tile: {
    borderRadius: spacing.md,
    borderWidth: 1,
    borderColor: DRAWING_TILE_BORDER,
    backgroundColor: DRAWING_PAPER,
  },
  // Explicit size: React Native puts a required asset's own size before the style.
  drawing: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  hit: {
    position: 'absolute',
    width: HIT,
    height: HIT,
  },
  caption: {
    textAlign: 'center',
    paddingTop: 4,
    fontSize: 12,
    lineHeight: 16,
  },
});
