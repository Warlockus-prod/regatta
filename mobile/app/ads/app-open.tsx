import { LinearGradient } from 'expo-linear-gradient';
import { Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AdSlot } from '../../src/ads/AdSlot';
import { APP_OPEN_TEXT } from '../../src/ads/showcase/content/app-open';
import { SHOWCASE_SCENES } from '../../src/ads/showcase/scenes';
import { useTechMode } from '../../src/ads/showcase/tech-mode';
import { usePicked } from '../../src/ads/showcase/text';
import { useAdsText } from '../../src/ads/strings';
import { placement } from '../../src/ads/vox-placements';
import { Button, Screen, Text, Wordmark } from '../../src/design-system/components';
import { colors, radii, spacing } from '../../src/design-system/tokens';
import { useI18n } from '../../src/i18n/context';

const SCENE = SHOWCASE_SCENES.find((scene) => scene.id === 'appOpen')!;
const PHOTO = require('../../assets/design/home-hero.jpg');
const ICON = require('../../assets/icon.png');
const PLACE = placement('banner320x480');
const APP_OPEN_SECONDS = 5;

/**
 * Showcase scene "App launch" (App Open format): a full-screen ad between the splash
 * screen and the first screen, under the app's own name, closing by itself. Here it
 * opens only from a button: a real launch of the app never shows an ad.
 */
export default function AdsAppOpenScene() {
  const { tl } = useI18n();
  const text = usePicked(APP_OPEN_TEXT);
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <Screen>
      <Stack.Screen options={{ title: tl(SCENE.title) }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <Image source={PHOTO} style={[styles.heroImage, { width: width - spacing.lg * 2 }]} resizeMode="cover" accessibilityIgnoresInvertColors />
          <LinearGradient colors={['rgba(10, 22, 40, 0)', 'rgba(10, 22, 40, 0.72)']} style={styles.heroShade} />
          <View style={styles.heroText}>
            <Wordmark size="m" style={styles.onPhoto} />
            <Text variant="caption" style={styles.onPhotoSoft}>{tl(SCENE.format)}</Text>
          </View>
        </View>
        <Text variant="body">{text.lead}</Text>
        <Text variant="caption" style={styles.secondary}>{text.rules}</Text>
        <Button size="large" onPress={() => setOpen(true)}>{text.show}</Button>
      </ScrollView>
      <Modal visible={open} animationType="fade" presentationStyle="fullScreen" onRequestClose={close}>
        <SafeAreaProvider>{open ? <AppOpenAd onClose={close} /> : null}</SafeAreaProvider>
      </Modal>
    </Screen>
  );
}

/**
 * The ad itself: the app's icon and name on top, the 320x480 place, "Continue to the app"
 * and a countdown. The countdown waits while the technical sheet is open, and in the
 * technical view the ad closes only with the button, so the request panel can be read.
 */
function AppOpenAd({ onClose }: { onClose: () => void }) {
  const text = usePicked(APP_OPEN_TEXT);
  const adsText = useAdsText();
  const techMode = useTechMode();
  const { width, height } = useWindowDimensions();
  const [left, setLeft] = useState(APP_OPEN_SECONDS);
  const [sheet, setSheet] = useState(false);
  // The 5 seconds start when the place shows something, not when the screen opens:
  // a creative that takes 2 s to load still gets its full 5 s on screen.
  const [shown, setShown] = useState(false);
  const onShown = useCallback(() => setShown(true), []);
  const held = techMode || sheet || !shown;

  useEffect(() => {
    if (held) return;
    if (left <= 0) {
      onClose();
      return;
    }
    const timer = setTimeout(() => setLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, held, onClose]);

  // A short phone still fits the whole poster between the name and the button.
  const slotWidth = Math.min(PLACE.width, width - spacing.lg * 2, Math.floor(((height - 300) * PLACE.width) / PLACE.height));
  return (
    <SafeAreaView style={styles.full} edges={['top', 'bottom']}>
      <View style={styles.brand}>
        <Image source={ICON} style={styles.icon} accessibilityIgnoresInvertColors />
        <Wordmark size="s" />
      </View>
      <ScrollView contentContainerStyle={styles.stage}>
        <AdSlot placement={PLACE} width={slotWidth} text={adsText} variant="showcase" house="course" onSheet={setSheet} onShown={onShown} />
      </ScrollView>
      <View style={styles.footer}>
        <Text variant="caption" style={[styles.secondary, styles.center]} accessibilityLiveRegion="polite">
          {techMode ? text.held : text.closesIn.replace('{n}', String(Math.max(0, left)))}
        </Text>
        <Button size="large" onPress={onClose}>{text.continue}</Button>
      </View>
    </SafeAreaView>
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
    top: '35%',
  },
  heroText: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  onPhoto: {
    color: colors.onPhoto,
  },
  onPhotoSoft: {
    color: 'rgba(255, 255, 255, 0.86)',
  },
  secondary: {
    color: colors.textSecondary,
  },
  center: {
    textAlign: 'center',
  },
  full: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 8,
  },
  stage: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
});
