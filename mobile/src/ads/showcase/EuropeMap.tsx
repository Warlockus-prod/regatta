import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../../design-system/tokens';
import { EUROPE_LAND_PATH, EUROPE_MAP_SIZE } from './europe-map.generated';

const LON0 = -12;
const LON1 = 40;
const LAT1 = 62;
const K = EUROPE_MAP_SIZE.width / ((LON1 - LON0) * (Math.PI / 180));
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

/** Latitude and longitude to map units, the projection of mobile/scripts/build-europe-map.py. */
export function project(lat: number, lon: number): { x: number; y: number } {
  return { x: ((lon - LON0) / (LON1 - LON0)) * EUROPE_MAP_SIZE.width, y: (merc(LAT1) - merc(lat)) * K };
}

export type MapView = { x: number; y: number; w: number; h: number };
export const WHOLE_MAP: MapView = { x: 0, y: 0, w: EUROPE_MAP_SIZE.width, h: EUROPE_MAP_SIZE.height };

/** A view of `size` map units around a point, kept inside the map. */
export function viewAround(lat: number, lon: number, w: number, h: number): MapView {
  const p = project(lat, lon);
  return {
    x: Math.min(Math.max(p.x - w / 2, 0), EUROPE_MAP_SIZE.width - w),
    y: Math.min(Math.max(p.y - h / 2, 0), EUROPE_MAP_SIZE.height - h),
    w,
    h,
  };
}

export type MapPin = { id: string; lat: number; lon: number; label: string; selected?: boolean };

/**
 * Land of Europe and the Mediterranean (Natural Earth) with tappable pins. Pins are
 * native buttons laid over the drawing, so they keep a 44 pt target and a name for
 * VoiceOver. `view` crops the map for the small tiles of the resorts scene.
 */
export function EuropeMap({
  width,
  height,
  view = WHOLE_MAP,
  pins = [],
  onPin,
}: {
  width: number;
  height: number;
  view?: MapView;
  pins?: readonly MapPin[];
  onPin?: (id: string) => void;
}) {
  const scale = width / view.w;
  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} preserveAspectRatio="xMidYMid slice">
        <Rect x={0} y={0} width={EUROPE_MAP_SIZE.width} height={EUROPE_MAP_SIZE.height} fill={colors.waterLight} />
        <Path d={EUROPE_LAND_PATH} fill={colors.sand} stroke={colors.textPrimary} strokeOpacity={0.4} strokeWidth={0.55 / Math.max(scale / 1.5, 1)} strokeLinejoin="round" />
        {pins.map((pin) => {
          const p = project(pin.lat, pin.lon);
          const r = (pin.selected ? 7 : 5) / scale;
          return (
            <Circle
              key={pin.id}
              cx={p.x}
              cy={p.y}
              r={r}
              fill={pin.selected ? colors.accentCyan : colors.textPrimary}
              stroke={colors.bgCard}
              strokeWidth={2 / scale}
            />
          );
        })}
      </Svg>
      {onPin
        ? pins.map((pin) => {
            const p = project(pin.lat, pin.lon);
            const left = (p.x - view.x) * scale - 22;
            const top = (p.y - view.y) * scale - 22;
            return (
              <Pressable
                key={pin.id}
                onPress={() => onPin(pin.id)}
                accessibilityRole="button"
                accessibilityLabel={pin.label}
                accessibilityState={{ selected: !!pin.selected }}
                style={[styles.hit, { left, top }]}
              />
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hit: {
    position: 'absolute',
    width: 44,
    height: 44,
  },
});
