import { Stack } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { VoxPrebid } from '../../modules/vox-prebid';
import { RequestPanel, statusFromFailure, type AdRequestState } from '../../src/ads/AdSlot';
import { REWARDED, RewardedPlayer } from '../../src/ads/RewardedPlayer';
import { ensurePrebidStarted, prebidConfigId, sdkAvailable, useAdSdk } from '../../src/ads/sdk';
import { useAdResultReport } from '../../src/ads/measure';
import { AdMark } from '../../src/ads/showcase/AdMark';
import { REWARD_NOW_TEXT } from '../../src/ads/showcase/content/reward-now';
import { SHOWCASE_SCENES } from '../../src/ads/showcase/scenes';
import { TechSheet } from '../../src/ads/showcase/TechSheet';
import { useTechMode } from '../../src/ads/showcase/tech-mode';
import { usePicked } from '../../src/ads/showcase/text';
import { useAdsText } from '../../src/ads/strings';
import { Button, Screen, Text } from '../../src/design-system/components';
import { AppSurface, DarkSurface } from '../../src/design-system/surface';
import { colors, darkColors, radii, spacing } from '../../src/design-system/tokens';
import { useI18n } from '../../src/i18n/context';

const SCENE = SHOWCASE_SCENES.find((scene) => scene.id === 'rewardNow')!;
const PHOTO = require('../../assets/ads/racer.jpg');
const INTRO_SECONDS = 5;
/** The SDK's own full screen waits until the intro modal has gone. */
const PREBID_AFTER_MS = 500;

type Stage = 'ready' | 'intro' | 'video' | 'racing';

/**
 * Showcase scene "Reward before the start" (rewarded interstitial): before the race the
 * app names the reward, a tactician's tip, and plays a video after 5 seconds unless the
 * player says no. The tip opens only after the SDK's completion event; saying no starts
 * the race without it.
 */
export default function AdsRewardNowScene() {
  const { tl } = useI18n();
  const text = usePicked(REWARD_NOW_TEXT);
  const adsText = useAdsText();
  const sdk = useAdSdk();
  const techMode = useTechMode();
  const { width } = useWindowDimensions();
  const [stage, setStage] = useState<Stage>('ready');
  const [tip, setTip] = useState(false);
  const [state, setState] = useState<AdRequestState>({ status: 'idle' });
  const startedAt = useRef(0);
  useAdResultReport(REWARDED, sdk, state, { bridge: sdkAvailable(sdk) });

  const watch = useCallback(() => {
    if (sdk === 'vox1') return setStage('video');
    setStage('racing');
    const prebid = VoxPrebid;
    if (!prebid) return setState({ status: 'error', detail: adsText.unavailable });
    startedAt.current = Date.now();
    setState({ status: 'loading' });
    const fail = (error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      setState({ status: statusFromFailure(message), ms: Date.now() - startedAt.current, detail: message });
    };
    setTimeout(() => {
      ensurePrebidStarted()
        .then(() => prebid.showRewarded(prebidConfigId(REWARDED)))
        .then((answer) => {
          setState({ status: answer.shown ? 'loaded' : 'noFill', ms: Date.now() - startedAt.current });
          if (answer.rewarded) setTip(true);
        }, fail);
    }, PREBID_AFTER_MS);
  }, [sdk, adsText.unavailable]);

  const begin = () => {
    setTip(false);
    setState({ status: 'idle' });
    setStage('intro');
  };
  const skip = useCallback(() => setStage('racing'), []);

  return (
    <Screen>
      <Stack.Screen options={{ title: tl(SCENE.title) }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <Image source={PHOTO} style={[styles.heroImage, { width: width - spacing.lg * 2 }]} resizeMode="cover" accessibilityIgnoresInvertColors />
          <View style={styles.heroShade} />
          {stage === 'racing' ? <Text variant="eyebrow" style={styles.onPhotoSoft}>{text.started.toUpperCase()}</Text> : null}
          <Text variant="title" style={styles.onPhoto}>{text.title}</Text>
          <Text variant="caption" style={styles.onPhotoSoft}>{text.meta}</Text>
        </View>

        {stage === 'racing' ? (
          <>
            {tip ? (
              <View style={styles.tip}>
                <Text variant="eyebrow" style={styles.eyebrow}>{text.tipTitle.toUpperCase()}</Text>
                <Text variant="body">{text.tip}</Text>
              </View>
            ) : (
              <Text variant="body" style={styles.secondary}>{text.noTip}</Text>
            )}
            <Button variant="secondary" onPress={begin}>{text.again}</Button>
          </>
        ) : (
          <>
            <Text variant="body" style={styles.secondary}>{text.about}</Text>
            <Button size="large" onPress={begin}>{text.start}</Button>
          </>
        )}
        {techMode ? <RequestPanel sdk={sdk} placement={REWARDED} state={state} text={adsText} /> : null}
      </ScrollView>

      <Modal visible={stage === 'intro' || stage === 'video'} animationType="fade" presentationStyle="fullScreen" onRequestClose={skip}>
        <SafeAreaProvider>
          {stage === 'video' ? (
            <RewardedPlayer
              text={adsText}
              onState={setState}
              onClose={(granted) => {
                setTip(granted);
                setStage('racing');
              }}
            />
          ) : stage === 'intro' ? (
            <RewardIntro onWatch={watch} onSkip={skip} state={state} />
          ) : null}
        </SafeAreaProvider>
      </Modal>
    </Screen>
  );
}

/**
 * The announcement before the video: what the reward is, a 5 second countdown to the
 * video and a way to start without it. The countdown waits while the technical sheet is
 * open; in the technical view the video starts only from the button.
 */
function RewardIntro({ onWatch, onSkip, state }: { onWatch: () => void; onSkip: () => void; state: AdRequestState }) {
  const text = usePicked(REWARD_NOW_TEXT);
  const adsText = useAdsText();
  const sdk = useAdSdk();
  const techMode = useTechMode();
  const [left, setLeft] = useState(INTRO_SECONDS);
  const [sheet, setSheet] = useState(false);
  const held = techMode || sheet;

  useEffect(() => {
    if (held) return;
    if (left <= 0) {
      onWatch();
      return;
    }
    const timer = setTimeout(() => setLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, held, onWatch]);

  return (
    <DarkSurface>
      {/* The status bar keeps the app's dark icons (a modal cannot switch them), so the
          strip under it stays paper and the dark announcement starts below it. */}
      <SafeAreaView testID="reward-intro-status" style={styles.introStatus} edges={['top']} />
      <SafeAreaView style={styles.intro} edges={['bottom']}>
        <View style={styles.introTop}>
          <AdMark tone="photo" onLongPress={() => setSheet(true)} />
        </View>
        <ScrollView contentContainerStyle={styles.introBody}>
          <Text variant="eyebrow" style={styles.introEyebrow}>{text.introEyebrow.toUpperCase()}</Text>
          <Text variant="title">{text.introTitle}</Text>
          <Text variant="body" style={styles.introSoft}>{text.introBody}</Text>
        </ScrollView>
        <View style={styles.introActions}>
          <Text variant="caption" style={[styles.introSoft, styles.center]} accessibilityLiveRegion="polite">
            {techMode ? text.held : text.videoIn.replace('{n}', String(Math.max(0, left)))}
          </Text>
          <Button size="large" onPress={onWatch}>{text.watchNow}</Button>
          <Button variant="ghost" onPress={onSkip}>{text.skip}</Button>
        </View>
      </SafeAreaView>
      <AppSurface>
        <TechSheet visible={sheet} onClose={() => setSheet(false)} format={adsText.formats.rewarded.title}>
          <RequestPanel sdk={sdk} placement={REWARDED} state={state} text={adsText} />
        </TechSheet>
      </AppSurface>
    </DarkSurface>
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
    justifyContent: 'flex-end',
    gap: 2,
    padding: spacing.lg,
    borderRadius: radii.photo,
    overflow: 'hidden',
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
    backgroundColor: 'rgba(10, 22, 40, 0.42)',
  },
  onPhoto: {
    color: colors.onPhoto,
  },
  onPhotoSoft: {
    color: 'rgba(255, 255, 255, 0.86)',
    letterSpacing: 0.4,
  },
  secondary: {
    color: colors.textSecondary,
  },
  center: {
    textAlign: 'center',
  },
  tip: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.sand,
  },
  eyebrow: {
    color: colors.eyebrow,
    letterSpacing: 1,
  },
  introStatus: {
    backgroundColor: colors.bgPrimary,
  },
  intro: {
    flex: 1,
    backgroundColor: darkColors.bgPrimary,
  },
  introTop: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  introBody: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  introEyebrow: {
    color: darkColors.eyebrow,
    letterSpacing: 1,
  },
  introSoft: {
    color: darkColors.textSecondary,
  },
  introActions: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
});
