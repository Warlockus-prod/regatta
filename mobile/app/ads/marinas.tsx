import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { UI_TERMS } from '../../../src/lib/product/catalog';
import { AdSlot } from '../../src/ads/AdSlot';
import { EuropeMap } from '../../src/ads/showcase/EuropeMap';
import { cardinal, coordinates, seasonRange } from '../../src/ads/showcase/content/geo';
import { MARINAS_TEXT } from '../../src/ads/showcase/content/marinas';
import { SHOWCASE_SPOTS } from '../../src/ads/showcase/content/spots';
import { EUROPE_MAP_SIZE } from '../../src/ads/showcase/europe-map.generated';
import { SHOWCASE_SCENES } from '../../src/ads/showcase/scenes';
import { usePicked } from '../../src/ads/showcase/text';
import { useSpotWeather } from '../../src/ads/showcase/useSpotWeather';
import { useAdsText } from '../../src/ads/strings';
import { placement } from '../../src/ads/vox-placements';
import { Button, Screen, Text } from '../../src/design-system/components';
import { colors, radii, spacing } from '../../src/design-system/tokens';
import { useI18n } from '../../src/i18n/context';

const SCENE = SHOWCASE_SCENES.find((scene) => scene.id === 'marinas')!;

/**
 * Showcase scene "Marinas on the map": a map of Europe with sailing spots; the card of
 * the chosen marina has live wind, the season and a 320x50 banner at its foot.
 */
export default function AdsMarinasScene() {
  const { lang, tl } = useI18n();
  const text = usePicked(MARINAS_TEXT);
  const adsText = useAdsText();
  const { width } = useWindowDimensions();
  const [selected, setSelected] = useState(SHOWCASE_SPOTS[0].id);
  const spot = SHOWCASE_SPOTS.find((item) => item.id === selected) ?? SHOWCASE_SPOTS[0];
  const { weather } = useSpotWeather(spot.lat, spot.lon);
  const mapWidth = width - spacing.lg * 2;
  const mapHeight = Math.round((mapWidth * EUROPE_MAP_SIZE.height) / EUROPE_MAP_SIZE.width);
  const kn = UI_TERMS.knots[lang];
  const windNow =
    weather.status === 'ok' ? `${Math.round(weather.data.wind.speedKn)} ${kn}, ${cardinal(weather.data.wind.dirDeg, lang)}` : weather.status === 'loading' ? '...' : '-';

  return (
    <Screen>
      <Stack.Screen options={{ title: tl(SCENE.title) }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.head}>
          <Text variant="title">{text.title}</Text>
          <Text variant="caption" style={styles.secondary}>{text.hint}</Text>
        </View>
        <View style={styles.map}>
          <EuropeMap
            width={mapWidth}
            height={mapHeight}
            pins={SHOWCASE_SPOTS.map((item) => ({ id: item.id, lat: item.lat, lon: item.lon, label: tl(item.name), selected: item.id === spot.id }))}
            onPin={setSelected}
          />
        </View>
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text variant="subtitle">{tl(spot.name)}</Text>
            <Text variant="caption" style={styles.secondary}>{`${tl(spot.region)} · ${coordinates(spot.lat, spot.lon, lang)}`}</Text>
          </View>
          <Text variant="body">{tl(spot.about)}</Text>
          <View style={styles.facts}>
            <Fact label={text.windNow} value={windNow} />
            <Fact label={text.season} value={seasonRange(spot.season[0], spot.season[1], lang)} />
            <Fact label={text.usually} value={tl(spot.wind)} />
          </View>
          <Button variant="secondary" onPress={() => router.push({ pathname: '/ads/weather', params: { spot: spot.id } })}>
            {text.weatherHere}
          </Button>
          <AdSlot placement={placement('banner320x50')} width={mapWidth - spacing.lg * 2} text={adsText} variant="showcase" house="spots" />
        </View>
      </ScrollView>
    </Screen>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text variant="caption" style={styles.secondary}>{label}</Text>
      <Text variant="body" style={styles.factValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  head: {
    gap: 2,
  },
  secondary: {
    color: colors.textSecondary,
  },
  map: {
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.bgCard,
  },
  cardHead: {
    gap: 2,
  },
  facts: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  fact: {
    flex: 1,
    gap: 2,
  },
  factValue: {
    fontWeight: '600',
  },
});
