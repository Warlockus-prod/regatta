import { LinearGradient } from 'expo-linear-gradient';
import { Stack } from 'expo-router';
import { Fragment, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { EuropeMap, viewAround } from '../../src/ads/showcase/EuropeMap';
import { NativeAdCard } from '../../src/ads/showcase/NativeAdCard';
import { MONTHS_FULL } from '../../src/ads/showcase/content/geo';
import { RESORTS_TEXT, RESORT_MONTHS, resortsInMonth } from '../../src/ads/showcase/content/resorts';
import { SHOWCASE_SCENES } from '../../src/ads/showcase/scenes';
import { usePicked } from '../../src/ads/showcase/text';
import { Screen, Text } from '../../src/design-system/components';
import { colors, radii, spacing } from '../../src/design-system/tokens';
import { useI18n } from '../../src/i18n/context';

const SCENE = SHOWCASE_SCENES.find((scene) => scene.id === 'resorts')!;
const HERO = require('../../assets/ads/turquoise-bay.jpg');
const TILE_HEIGHT = 132;

/**
 * Showcase scene "Where to sail": sailing areas for the chosen month, each on a map tile,
 * with a native ad drawn as the second card of the feed.
 */
export default function AdsResortsScene() {
  const { lang, tl } = useI18n();
  const text = usePicked(RESORTS_TEXT);
  const { width } = useWindowDimensions();
  const [month, setMonth] = useState<number>(7);
  const cardWidth = width - spacing.lg * 2;
  const resorts = resortsInMonth(month);
  // A map tile spans about 9 degrees of longitude around the area, in the shape of the card.
  const tileUnits = { w: 66, h: (66 * TILE_HEIGHT) / cardWidth };

  return (
    <Screen>
      <Stack.Screen options={{ title: tl(SCENE.title) }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <Image source={HERO} style={[styles.heroImage, { width: cardWidth }]} resizeMode="cover" accessibilityIgnoresInvertColors />
          <LinearGradient colors={['rgba(10, 22, 40, 0)', 'rgba(10, 22, 40, 0.7)']} style={styles.heroShade} />
          <View style={styles.heroText}>
            <Text variant="title" style={styles.onPhoto}>{text.title}</Text>
            <Text variant="body" style={styles.onPhotoSoft}>{text.intro}</Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityLabel={text.month}>
          {RESORT_MONTHS.map((m) => {
            const selected = m === month;
            return (
              <Pressable
                key={m}
                onPress={() => setMonth(m)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text variant="body" style={selected ? styles.chipTextSelected : styles.chipText}>{MONTHS_FULL[lang][m - 1]}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {resorts.map((resort, index) => (
          <Fragment key={resort.id}>
            <View style={styles.card}>
              <EuropeMap
                width={cardWidth}
                height={TILE_HEIGHT}
                view={viewAround(resort.lat, resort.lon, tileUnits.w, tileUnits.h)}
                pins={[{ id: resort.id, lat: resort.lat, lon: resort.lon, label: tl(resort.name), selected: true }]}
              />
              <View style={styles.body}>
                <Text variant="eyebrow" style={styles.eyebrow}>{tl(resort.country).toUpperCase()}</Text>
                <Text variant="subtitle">{tl(resort.name)}</Text>
                <Text variant="body" style={styles.secondary}>{tl(resort.tagline)}</Text>
                <View style={styles.tags}>
                  {[tl(resort.wind), tl(resort.feature), text.levels[resort.level]].map((tag) => (
                    <View key={tag} style={styles.tag}>
                      <Text variant="caption" style={styles.tagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
            {index === 0 ? <NativeAdCard width={cardWidth} house="course" /> : null}
          </Fragment>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  hero: {
    height: 200,
    borderRadius: radii.photo,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: colors.waterDark,
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 200,
  },
  heroShade: {
    ...StyleSheet.absoluteFillObject,
    top: '30%',
  },
  heroText: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  onPhoto: {
    color: colors.onPhoto,
  },
  onPhotoSoft: {
    color: 'rgba(255, 255, 255, 0.88)',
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
  card: {
    borderRadius: radii.card,
    overflow: 'hidden',
    backgroundColor: colors.bgCard,
  },
  body: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  eyebrow: {
    color: colors.eyebrow,
    letterSpacing: 1,
  },
  secondary: {
    color: colors.textSecondary,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.bgSecondary,
  },
  tagText: {
    color: colors.textPrimary,
  },
});
