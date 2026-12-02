import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { UI_TERMS } from '../../../src/lib/product/catalog';
import { AdSlot } from '../../src/ads/AdSlot';
import { Compass } from '../../src/ads/showcase/Compass';
import { beaufort, cardinal, compassLetters, decimal, seasonRange, windFrom } from '../../src/ads/showcase/content/geo';
import { SHOWCASE_SPOTS, deviceTimeZone, spotById, spotForTimeZone } from '../../src/ads/showcase/content/spots';
import { WEATHER_TEXT } from '../../src/ads/showcase/content/weather';
import { SHOWCASE_SCENES } from '../../src/ads/showcase/scenes';
import { usePicked } from '../../src/ads/showcase/text';
import { useSpotWeather } from '../../src/ads/showcase/useSpotWeather';
import { useAdsText } from '../../src/ads/strings';
import { placement } from '../../src/ads/vox-placements';
import { Button, Screen, Text } from '../../src/design-system/components';
import { colors, radii, spacing } from '../../src/design-system/tokens';
import { useI18n } from '../../src/i18n/context';

const SCENE = SHOWCASE_SCENES.find((scene) => scene.id === 'weather')!;

/**
 * Showcase scene "Weather on the water": live wind, waves and current for a sailing spot
 * (the phone's time zone picks the first one, no location is asked), a 300x250 banner in
 * the feed and a 320x50 banner pinned to the bottom.
 */
export default function AdsWeatherScene() {
  const { lang, tl } = useI18n();
  const text = usePicked(WEATHER_TEXT);
  const adsText = useAdsText();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ spot?: string }>();
  const initial = useMemo(() => {
    const asked = spotById(params.spot);
    return asked ? { spot: asked, matched: false } : spotForTimeZone(deviceTimeZone());
  }, [params.spot]);
  const [spotId, setSpotId] = useState(initial.spot.id);
  const spot = spotById(spotId) ?? initial.spot;
  const { weather, retry } = useSpotWeather(spot.lat, spot.lon);
  const kn = UI_TERMS.knots[lang];
  const m = UI_TERMS.metres[lang];
  const s = UI_TERMS.seconds[lang];
  const data = weather.status === 'ok' ? weather.data : null;
  const speed = data ? Math.round(data.wind.speedKn) : null;
  const tipKey = speed === null ? null : beaufort(speed) <= 2 ? 'calm' : beaufort(speed) <= 4 ? 'moderate' : beaufort(speed) === 5 ? 'fresh' : 'strong';
  const slotWidth = width - spacing.lg * 2;

  return (
    <Screen>
      <Stack.Screen options={{ title: tl(SCENE.title) }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.head}>
          <Text variant="title">{tl(spot.name)}</Text>
          <Text variant="caption" style={styles.secondary}>
            {spot.id === initial.spot.id && initial.matched ? `${tl(spot.region)} · ${text.nearest}` : tl(spot.region)}
          </Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {SHOWCASE_SPOTS.map((item) => {
            const selected = item.id === spot.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setSpotId(item.id)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text variant="body" style={selected ? styles.chipTextSelected : styles.chipText}>{tl(item.name)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.wind}>
          <View style={styles.windText}>
            <Text variant="eyebrow" style={styles.eyebrow}>{text.now.toUpperCase()}</Text>
            {weather.status === 'loading' ? (
              <View style={styles.loading}>
                <ActivityIndicator color={colors.accentCyan} />
                <Text variant="caption" style={styles.secondary}>{text.loading}</Text>
              </View>
            ) : null}
            {weather.status === 'error' ? (
              <View style={styles.loading}>
                <Text variant="body" style={styles.secondary}>{text.error}</Text>
                <Button variant="secondary" onPress={retry}>{text.retry}</Button>
              </View>
            ) : null}
            {data && speed !== null ? (
              <>
                <View style={styles.speedRow}>
                  <Text style={styles.speed} accessibilityLabel={`${speed} ${kn}`}>{String(speed)}</Text>
                  <Text variant="subtitle" style={styles.unit}>{kn}</Text>
                </View>
                <Text variant="subtitle">{windFrom(data.wind.dirDeg, lang)}</Text>
                <Text variant="caption" style={styles.secondary}>
                  {`${data.wind.gustKn === null ? text.noGusts : `${text.gustsUpTo} ${Math.round(data.wind.gustKn)} ${kn}`} · ${beaufort(speed)} Bft`}
                </Text>
              </>
            ) : null}
          </View>
          <Compass fromDeg={data ? data.wind.dirDeg : null} letters={compassLetters(lang)} size={124} />
        </View>

        <View style={styles.tiles}>
          <Tile
            label={text.wave}
            value={data?.wave ? `${decimal(data.wave.heightM, 1, lang)} ${m}` : text.noData}
            caption={data?.wave ? `${text.period} ${Math.round(data.wave.periodS)} ${s}` : ''}
          />
          <Tile
            label={text.current}
            value={data?.current ? `${decimal(data.current.setKn, 1, lang)} ${kn}` : text.noData}
            caption={data?.current ? `${text.towards} ${cardinal(data.current.dirDeg, lang)}` : ''}
          />
          <Tile label={text.season} value={seasonRange(spot.season[0], spot.season[1], lang)} caption={tl(spot.wind)} />
        </View>

        {tipKey ? (
          <View style={styles.tip}>
            <Text variant="eyebrow" style={styles.eyebrow}>{text.tipLabel.toUpperCase()}</Text>
            <Text variant="body">{text.tips[tipKey]}</Text>
          </View>
        ) : null}

        <AdSlot placement={placement('banner300x250')} width={slotWidth} text={adsText} variant="showcase" house="course" />

        <Text variant="caption" style={styles.secondary}>
          {`${tl(spot.about)} ${data ? data.attribution : 'Weather data by Open-Meteo.com (CC BY 4.0).'} ${text.disclaimer}`}
        </Text>
      </ScrollView>
      <View style={styles.bottom}>
        <AdSlot placement={placement('banner320x50')} width={slotWidth} text={adsText} variant="showcase" house="race" />
      </View>
    </Screen>
  );
}

function Tile({ label, value, caption }: { label: string; value: string; caption: string }) {
  return (
    <View style={styles.tile}>
      <Text variant="caption" style={styles.secondary}>{label}</Text>
      <Text variant="subtitle">{value}</Text>
      {caption ? <Text variant="caption" style={styles.secondary}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xl,
  },
  head: {
    gap: 2,
  },
  secondary: {
    color: colors.textSecondary,
  },
  chips: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.bgCard,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderCyanSoft,
  },
  chipSelected: {
    backgroundColor: colors.accentCyan,
    borderColor: colors.accentCyan,
  },
  chipText: {
    color: colors.textPrimary,
  },
  chipTextSelected: {
    color: colors.onPhoto,
  },
  wind: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.bgCard,
  },
  windText: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    color: colors.eyebrow,
    letterSpacing: 1,
  },
  loading: {
    gap: spacing.sm,
    paddingVertical: spacing.md,
    alignItems: 'flex-start',
  },
  speedRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  speed: {
    fontSize: 64,
    lineHeight: 70,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  unit: {
    color: colors.textSecondary,
  },
  tiles: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tile: {
    flex: 1,
    gap: 2,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.bgCard,
  },
  tip: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.sand,
  },
  bottom: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.bgPrimary,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderCyanFaint,
  },
});
