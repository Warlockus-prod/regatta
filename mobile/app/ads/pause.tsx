import { Stack, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AdSlot } from '../../src/ads/AdSlot';
import { PAUSE_TEXT } from '../../src/ads/showcase/content/pause';
import { SHOWCASE_SCENES } from '../../src/ads/showcase/scenes';
import { usePicked } from '../../src/ads/showcase/text';
import { useAdsText } from '../../src/ads/strings';
import { placement } from '../../src/ads/vox-placements';
import { Button, Text } from '../../src/design-system/components';
import { colors, radii, spacing } from '../../src/design-system/tokens';
import { useI18n } from '../../src/i18n/context';

const SCENE = SHOWCASE_SCENES.find((scene) => scene.id === 'pause')!;
const PHOTO = require('../../assets/ads/harbour-bridge.jpg');
const PLACE = placement('banner300x250');
/** The race clock when the scene opens: the boat is mid-race, the player just pressed pause. */
const RACE_CLOCK_AT_OPEN = 252;

/**
 * Showcase scene "Race paused": a 300x250 place on the pause screen of a race, and only
 * there. The scene opens paused; Resume takes the place away (its view unmounts, so no
 * request runs while the boat is steered), Pause brings a new one.
 */
export default function AdsPauseScene() {
  const { tl } = useI18n();
  const text = usePicked(PAUSE_TEXT);
  const adsText = useAdsText();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [paused, setPaused] = useState(true);
  const [seconds, setSeconds] = useState(RACE_CLOCK_AT_OPEN);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [paused]);

  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const slotWidth = Math.min(PLACE.width, width - spacing.lg * 4);
  const restart = () => {
    setSeconds(0);
    setPaused(false);
  };

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: tl(SCENE.title) }} />
      <Image source={PHOTO} style={styles.photo} resizeMode="cover" accessibilityIgnoresInvertColors />
      <View style={styles.hud}>
        <Text variant="caption" style={styles.chip}>{`${text.place} 3 / 8`}</Text>
        <Text variant="caption" style={styles.chip}>{`${text.mark} 2 / 4`}</Text>
        <Text variant="caption" style={styles.chip} accessibilityRole="timer">{clock}</Text>
        <View style={styles.spacer} />
        {paused ? null : (
          <Pressable onPress={() => setPaused(true)} accessibilityRole="button" accessibilityLabel={text.pause} style={styles.pauseButton} hitSlop={8}>
            <View style={styles.bar} />
            <View style={styles.bar} />
          </Pressable>
        )}
      </View>

      {paused ? (
        <View style={[StyleSheet.absoluteFill, styles.shade]}>
          <ScrollView contentContainerStyle={[styles.sheetScroll, { paddingBottom: insets.bottom + spacing.lg }]}>
            <View style={styles.sheet}>
              <Text variant="title">{text.paused}</Text>
              <Text variant="caption" style={styles.secondary}>{`${text.meta} · ${clock}`}</Text>
              <AdSlot placement={PLACE} width={slotWidth} text={adsText} variant="showcase" house="race" />
              <View style={styles.actions}>
                <Button size="large" onPress={() => setPaused(false)}>{text.resume}</Button>
                <Button variant="secondary" onPress={restart}>{text.restart}</Button>
                <Button variant="ghost" onPress={() => router.back()}>{text.exit}</Button>
              </View>
              <Text variant="caption" style={styles.secondary}>{text.hint}</Text>
            </View>
          </ScrollView>
        </View>
      ) : (
        <View style={[styles.note, { bottom: insets.bottom + spacing.lg }]} pointerEvents="none">
          <Text variant="caption" style={styles.noteText}>{text.racing}</Text>
        </View>
      )}
    </View>
  );
}

const PHOTO_PANEL = 'rgba(10, 22, 40, 0.66)';

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.waterDark,
  },
  photo: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  chip: {
    color: colors.onPhoto,
    backgroundColor: PHOTO_PANEL,
    borderRadius: radii.pill,
    overflow: 'hidden',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    fontVariant: ['tabular-nums'],
  },
  spacer: {
    flex: 1,
  },
  pauseButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: PHOTO_PANEL,
  },
  bar: {
    width: 5,
    height: 16,
    borderRadius: 2,
    backgroundColor: colors.onPhoto,
  },
  shade: {
    backgroundColor: 'rgba(10, 22, 40, 0.5)',
  },
  sheetScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.bgCard,
  },
  secondary: {
    color: colors.textSecondary,
  },
  actions: {
    gap: spacing.sm,
  },
  note: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    alignItems: 'center',
  },
  noteText: {
    color: colors.onPhoto,
    backgroundColor: PHOTO_PANEL,
    borderRadius: radii.pill,
    overflow: 'hidden',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    textAlign: 'center',
  },
});
