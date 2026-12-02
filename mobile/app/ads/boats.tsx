import { LinearGradient } from 'expo-linear-gradient';
import { Stack, router } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { UI_TERMS } from '../../../src/lib/product/catalog';
import { AdSlot } from '../../src/ads/AdSlot';
import { BOATS_TEXT, BOAT_STORIES, type BoatStory } from '../../src/ads/showcase/content/boats';
import { decimal } from '../../src/ads/showcase/content/geo';
import { SHOWCASE_SCENES } from '../../src/ads/showcase/scenes';
import { usePicked, useShowcaseText } from '../../src/ads/showcase/text';
import { useAdsText } from '../../src/ads/strings';
import { placement } from '../../src/ads/vox-placements';
import { Screen, Text } from '../../src/design-system/components';
import { colors, radii, spacing } from '../../src/design-system/tokens';
import { useI18n } from '../../src/i18n/context';

const SCENE = SHOWCASE_SCENES.find((scene) => scene.id === 'boats')!;
const AD_PAGE = 2;
type Page = { kind: 'story'; story: BoatStory } | { kind: 'ad' };
const PAGES: readonly Page[] = [
  ...BOAT_STORIES.slice(0, AD_PAGE).map((story) => ({ kind: 'story' as const, story })),
  { kind: 'ad' },
  ...BOAT_STORIES.slice(AD_PAGE).map((story) => ({ kind: 'story' as const, story })),
];

/**
 * Showcase scene "Boat tour": full-screen stories of boat types; the third page belongs to
 * a 300x600 ad, the way stories feeds place it.
 */
export default function AdsBoatsScene() {
  const { lang, tl } = useI18n();
  const text = usePicked(BOATS_TEXT);
  const showcase = useShowcaseText();
  const adsText = useAdsText();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  const [page, setPage] = useState(0);
  const scroller = useRef<ScrollView>(null);
  const go = (next: number) => {
    const clamped = Math.max(0, Math.min(PAGES.length - 1, next));
    scroller.current?.scrollTo({ x: clamped * width, animated: true });
    setPage(clamped);
  };
  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(event.nativeEvent.contentOffset.x / width));
  const adWidth = Math.max(160, Math.min(300, Math.floor((height - insets.bottom - 160) / 2)));
  const unit = (u?: 'm' | 'kn') => (u === 'm' ? ` ${UI_TERMS.metres[lang]}` : u === 'kn' ? ` ${UI_TERMS.knots[lang]}` : '');
  const nextStory = PAGES[AD_PAGE + 1];

  return (
    <Screen noBottomInset style={styles.screen}>
      <Stack.Screen options={{ title: tl(SCENE.title) }} />
      <View style={styles.stage} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
        <ScrollView
          ref={scroller}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          scrollEventThrottle={16}
        >
          {PAGES.map((item, index) =>
            item.kind === 'ad' ? (
              <View key="ad" style={[styles.page, styles.adPage, { width, height }]}>
                {Math.abs(page - index) <= 1 && height > 0 ? (
                  <AdSlot placement={placement('banner300x600')} width={adWidth} text={adsText} variant="showcase" house="race" markTone="photo" />
                ) : null}
                {nextStory?.kind === 'story' ? (
                  <Text variant="caption" style={styles.adNext}>{`${text.nextUp}: ${tl(nextStory.story.title)}`}</Text>
                ) : null}
              </View>
            ) : (
              <View key={item.story.id} style={[styles.page, { width, height }]}>
                <Image source={item.story.image} style={[styles.fill, { width, height }]} resizeMode="cover" accessibilityIgnoresInvertColors />
                <LinearGradient colors={['rgba(10, 22, 40, 0)', 'rgba(10, 22, 40, 0.86)']} style={styles.shade} />
                <View style={styles.story}>
                  <Text variant="eyebrow" style={styles.eyebrow}>{tl(item.story.kind).toUpperCase()}</Text>
                  <Text variant="title" style={styles.onPhoto}>{tl(item.story.title)}</Text>
                  <Text variant="body" style={styles.onPhotoSoft}>{tl(item.story.body)}</Text>
                  <View style={styles.facts}>
                    {item.story.facts.map((fact) => (
                      <View key={fact.label} style={styles.fact}>
                        <Text variant="subtitle" style={styles.onPhoto}>{`${fact.value.includes('.') ? decimal(Number(fact.value), 1, lang) : fact.value}${unit(fact.unit)}`}</Text>
                        <Text variant="caption" style={styles.onPhotoSoft}>{text.labels[fact.label]}</Text>
                      </View>
                    ))}
                  </View>
                  {index === PAGES.length - 1 ? (
                    <Pressable onPress={() => router.push('/ads/anatomy')} accessibilityRole="link" style={styles.cta}>
                      <Text variant="subtitle" style={styles.onPhoto}>{text.anatomy}</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ),
          )}
        </ScrollView>

        <View style={styles.top} pointerEvents="box-none">
          <View style={styles.progress}>
            {PAGES.map((_, index) => (
              <View key={index} style={[styles.segment, index <= page && styles.segmentDone]} />
            ))}
          </View>
          <Text variant="caption" style={styles.counter}>{`${page + 1} ${text.counter} ${PAGES.length}`}</Text>
        </View>

        <View style={[styles.nav, { bottom: insets.bottom + spacing.sm }]}>
          {page > 0 ? (
            <Pressable onPress={() => go(page - 1)} accessibilityRole="button" accessibilityLabel={showcase.back} style={styles.navButton}>
              <Text variant="subtitle" style={styles.onPhoto}>{'<'}</Text>
            </Pressable>
          ) : <View style={styles.navSpacer} />}
          <Text variant="caption" style={styles.onPhotoSoft}>{text.swipe}</Text>
          {page < PAGES.length - 1 ? (
            <Pressable onPress={() => go(page + 1)} accessibilityRole="button" accessibilityLabel={showcase.next} style={styles.navButton}>
              <Text variant="subtitle" style={styles.onPhoto}>{'>'}</Text>
            </Pressable>
          ) : <View style={styles.navSpacer} />}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#0a1628',
  },
  stage: {
    flex: 1,
    backgroundColor: '#0a1628',
  },
  page: {
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  adPage: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingBottom: 80,
  },
  adNext: {
    color: 'rgba(255, 255, 255, 0.72)',
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  shade: {
    ...StyleSheet.absoluteFillObject,
    top: '38%',
  },
  story: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 96,
    gap: spacing.sm,
  },
  eyebrow: {
    color: 'rgba(255, 255, 255, 0.8)',
    letterSpacing: 1.2,
  },
  onPhoto: {
    color: colors.onPhoto,
  },
  onPhotoSoft: {
    color: 'rgba(255, 255, 255, 0.86)',
  },
  facts: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.sm,
  },
  fact: {
    gap: 0,
  },
  cta: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: radii.control,
    backgroundColor: colors.accentCyan,
  },
  top: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.lg,
    right: spacing.lg,
    gap: spacing.xs,
  },
  progress: {
    flexDirection: 'row',
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  segmentDone: {
    backgroundColor: colors.onPhoto,
  },
  counter: {
    alignSelf: 'flex-end',
    color: 'rgba(255, 255, 255, 0.86)',
  },
  nav: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navSpacer: {
    width: 44,
    height: 44,
  },
  navButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
});
