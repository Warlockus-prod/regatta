import { LinearGradient } from 'expo-linear-gradient';
import { Stack, router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { FormatCatalog } from '../../src/ads/FormatCatalog';
import { SHOWCASE_GROUPS, SHOWCASE_SCENES } from '../../src/ads/showcase/scenes';
import { useTechMode } from '../../src/ads/showcase/tech-mode';
import { useShowcaseText } from '../../src/ads/showcase/text';
import { ViewSwitch } from '../../src/ads/showcase/ViewSwitch';
import { useAdsText } from '../../src/ads/strings';
import { ListRow, Screen, Text } from '../../src/design-system/components';
import { colors, radii, spacing } from '../../src/design-system/tokens';
import { useI18n } from '../../src/i18n/context';

const HERO = require('../../assets/ads/marina-sunset.jpg');

/**
 * Settings -> Ads. By default the showcase; with "Technical view" on (the switch at the
 * end of both screens, kept on the device) the technical format catalogue, as the tab
 * was before the showcase (owner 2026-12-01).
 */
export default function AdsScreen() {
  const technical = useTechMode();
  const adsText = useAdsText();
  return technical ? <FormatCatalog title={adsText.title} /> : <AdsShowcase />;
}

/**
 * The showcase: scenes of the app and of the game, each with one ad format where it would live; no
 * ids or SDK details on screen (a long press on an «Ad» mark opens them). Settings at the
 * end: the "Technical view" switch and a row to the format catalogue. This screen sends
 * no ad request: requests go out only from an open scene.
 */
function AdsShowcase() {
  const text = useShowcaseText();
  const adsText = useAdsText();
  const { tl } = useI18n();
  const { width } = useWindowDimensions();
  const cardWidth = Math.floor((width - spacing.lg * 2 - spacing.md) / 2);
  const thumbHeight = Math.round((cardWidth * 3) / 4);
  return (
    <Screen>
      <Stack.Screen options={{ title: adsText.title }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <Image source={HERO} style={[styles.heroImage, { width: width - spacing.lg * 2 }]} resizeMode="cover" accessibilityIgnoresInvertColors />
          <LinearGradient colors={['rgba(10, 22, 40, 0)', 'rgba(10, 22, 40, 0.72)']} style={styles.heroShade} />
          <View style={styles.heroText}>
            <Text variant="eyebrow" style={styles.heroEyebrow}>{text.hub.eyebrow.toUpperCase()}</Text>
            <Text variant="title" style={styles.heroTitle}>{text.hub.title}</Text>
          </View>
        </View>
        <Text variant="body" style={styles.intro}>{text.hub.intro}</Text>

        {SHOWCASE_GROUPS.map((group) => (
          <View key={group} style={styles.group}>
            <Text variant="muted" style={styles.sectionLabel} accessibilityRole="header">{text.hub.groups[group].toUpperCase()}</Text>
            <View style={styles.grid}>
              {SHOWCASE_SCENES.filter((scene) => scene.group === group).map((scene) => {
                const title = tl(scene.title);
                const format = tl(scene.format);
                return (
                  <Pressable
                    key={scene.id}
                    onPress={() => router.push(scene.route)}
                    accessibilityRole="button"
                    accessibilityLabel={title}
                    accessibilityHint={format}
                    style={({ pressed }) => [styles.card, { width: cardWidth }, pressed && styles.pressed]}
                  >
                    <View style={[styles.thumb, { height: thumbHeight }, scene.fit === 'contain' && styles.thumbPaper]}>
                      <Image
                        source={scene.image}
                        style={{ width: cardWidth, height: scene.fit === 'contain' ? thumbHeight - spacing.sm * 2 : thumbHeight }}
                        resizeMode={scene.fit}
                        accessibilityIgnoresInvertColors
                      />
                    </View>
                    <View style={styles.cardText}>
                      <Text variant="subtitle" style={styles.cardTitle}>{title}</Text>
                      <Text variant="caption" style={styles.secondary}>{format}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}

        <View style={styles.settings}>
          <Text variant="muted" style={styles.sectionLabel}>{text.view.section.toUpperCase()}</Text>
          <View style={styles.catalog}>
            <ViewSwitch style={styles.switchRow} />
            <ListRow title={text.hub.catalog} caption={text.hub.catalogHint} onPress={() => router.push('/ads/formats')} noBorder />
          </View>
        </View>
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
    height: 220,
    borderRadius: radii.photo,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: colors.waterDark,
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 220,
  },
  heroShade: {
    ...StyleSheet.absoluteFillObject,
    top: '35%',
  },
  heroText: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  heroEyebrow: {
    color: colors.onPhoto,
    letterSpacing: 1.2,
  },
  heroTitle: {
    color: colors.onPhoto,
  },
  intro: {
    color: colors.textSecondary,
  },
  group: {
    marginTop: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  card: {
    borderRadius: radii.card,
    overflow: 'hidden',
    backgroundColor: colors.bgCard,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderCyanFaint,
  },
  pressed: {
    opacity: 0.85,
  },
  thumb: {
    overflow: 'hidden',
    backgroundColor: colors.waterLight,
  },
  thumbPaper: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.sand,
  },
  cardText: {
    padding: spacing.md,
    gap: 2,
  },
  cardTitle: {
    fontSize: 16,
    lineHeight: 21,
  },
  secondary: {
    color: colors.textSecondary,
  },
  settings: {
    marginTop: spacing.sm,
  },
  sectionLabel: {
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  switchRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderCyanFaint,
  },
  catalog: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.bgCard,
  },
});
