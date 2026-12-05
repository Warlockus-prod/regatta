import { Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { VoxAds } from '../../modules/vox-ads';
import { VoxPrebid } from '../../modules/vox-prebid';
import { RequestPanel, statusFromFailure, type AdRequestState } from '../../src/ads/AdSlot';
import { REWARDED, RewardedPlayer } from '../../src/ads/RewardedPlayer';
import { fullScreenSteps, showFirstFullScreen } from '../../src/ads/full-screen';
import { ensurePrebidStarted, prebidConfigId, sdkAvailable, useAdSdk } from '../../src/ads/sdk';
import { useAdResultReport } from '../../src/ads/measure';
import { AdMark } from '../../src/ads/showcase/AdMark';
import { TechSheet } from '../../src/ads/showcase/TechSheet';
import { FINISH_BOATS, FINISH_RACES, FINISH_TEXT } from '../../src/ads/showcase/content/finish';
import { SHOWCASE_SCENES } from '../../src/ads/showcase/scenes';
import { useTechMode } from '../../src/ads/showcase/tech-mode';
import { usePicked } from '../../src/ads/showcase/text';
import { useAdsText } from '../../src/ads/strings';
import { placement, type VoxPlacement } from '../../src/ads/vox-placements';
import { Button, Screen, Text } from '../../src/design-system/components';
import { colors, radii, spacing } from '../../src/design-system/tokens';
import { useI18n } from '../../src/i18n/context';

const SCENE = SHOWCASE_SCENES.find((scene) => scene.id === 'finish')!;
const PHOTO = require('../../assets/design/race-card.jpg');
const MEDALS = ['gold', 'silver', 'bronze'] as const;

function shift(time: string, seconds: number): string {
  const [m, s] = time.split(':').map(Number);
  const total = m * 60 + s + seconds;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * Showcase scene "Race finish": the result of a three-race series. A rewarded video
 * unlocks the tactician's tip for the next race; "Next race" may show a full-screen ad
 * before the next result, and goes on when the place has none.
 */
export default function AdsFinishScene() {
  const { lang, tl } = useI18n();
  const text = usePicked(FINISH_TEXT);
  const adsText = useAdsText();
  const sdk = useAdSdk();
  const techMode = useTechMode();
  const { width } = useWindowDimensions();
  const [race, setRace] = useState(0);
  const [tip, setTip] = useState(false);
  const [player, setPlayer] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [rewardState, setRewardState] = useState<AdRequestState>({ status: 'idle' });
  const [fullState, setFullState] = useState<AdRequestState>({ status: 'idle' });
  const [asked, setAsked] = useState<VoxPlacement>(placement('fullScreen1080x1920'));
  const startedAt = useRef(0);
  useAdResultReport(REWARDED, sdk, rewardState, { bridge: sdkAvailable(sdk) });
  useAdResultReport(asked, sdk, fullState, { bridge: sdkAvailable(sdk) });
  const result = FINISH_RACES[race];
  const medal = result.place <= 3 ? text.medals[MEDALS[result.place - 1]] : null;

  const fail = (set: (state: AdRequestState) => void) => (error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    set({ status: statusFromFailure(message), ms: Date.now() - startedAt.current, detail: message });
  };

  const watch = () => {
    if (sdk === 'vox1') return setPlayer(true);
    const prebid = VoxPrebid;
    if (!prebid) return setRewardState({ status: 'error', detail: adsText.unavailable });
    startedAt.current = Date.now();
    setRewardState({ status: 'loading' });
    ensurePrebidStarted()
      .then(() => prebid.showRewarded(prebidConfigId(REWARDED)))
      .then((answer) => {
        setRewardState({ status: answer.shown ? 'loaded' : 'noFill', ms: Date.now() - startedAt.current });
        if (answer.rewarded) setTip(true);
      }, fail(setRewardState));
  };

  const advance = () => {
    setRace((n) => (n + 1) % FINISH_RACES.length);
    setTip(false);
  };

  const next = () => {
    startedAt.current = Date.now();
    const done = (shown: boolean) => {
      setFullState({ status: shown ? 'loaded' : 'noFill', ms: Date.now() - startedAt.current });
      advance();
    };
    const onError = (error: unknown) => {
      fail(setFullState)(error);
      advance();
    };
    if (sdk === 'vox1' && VoxAds) {
      const native = VoxAds;
      setFullState({ status: 'loading' });
      showFirstFullScreen(fullScreenSteps(), (placeId, pageUrl) => native.showFullScreen(placeId, 3, pageUrl, lang), (step) => setAsked(step.placement)).then(
        () => done(true),
        onError,
      );
      return;
    }
    const prebid = VoxPrebid;
    if (sdk === 'vox2' && prebid) {
      setFullState({ status: 'loading' });
      ensurePrebidStarted()
        .then(() => prebid.showInterstitial(prebidConfigId(placement('interstitial')), false))
        .then((answer) => done(answer.shown), onError);
      return;
    }
    // No SDK in this build: the series simply goes on.
    advance();
  };

  const panels = (
    <>
      <RequestPanel sdk={sdk} placement={REWARDED} state={rewardState} text={adsText} />
      <RequestPanel sdk={sdk} placement={asked} state={fullState} text={adsText} />
    </>
  );

  const rows = [1, 2, 3, 4].map((position) => {
    const mine = position === result.place;
    const bot = FINISH_BOATS[(position - (position > result.place ? 2 : 1) + race) % FINISH_BOATS.length];
    return { position, mine, name: mine ? text.you : tl(bot), time: mine ? result.time : shift(result.time, (position - result.place) * 9) };
  });

  return (
    <Screen>
      <Stack.Screen options={{ title: tl(SCENE.title) }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.result}>
          <Image source={PHOTO} style={[styles.photo, { width: width - spacing.lg * 2 }]} resizeMode="cover" accessibilityIgnoresInvertColors />
          <View style={styles.resultShade} />
          <Text variant="caption" style={styles.onPhotoSoft}>{`${text.race} ${race + 1} / ${FINISH_RACES.length} · ${text.meta}`}</Text>
          <Text style={styles.place}>{String(result.place)}</Text>
          <Text variant="subtitle" style={styles.onPhoto}>{text.placeOf}</Text>
          <Text variant="caption" style={styles.onPhotoSoft}>{medal ? `${medal} · ${result.time}` : result.time}</Text>
        </View>

        <View style={styles.table}>
          {rows.map((row) => (
            <View key={row.position} style={[styles.row, row.mine && styles.rowMine]}>
              <Text variant="body" style={styles.position}>{String(row.position)}</Text>
              <Text variant="body" style={[styles.name, row.mine && styles.mine]}>{row.name}</Text>
              <Text variant="body" style={styles.secondary}>{row.time}</Text>
            </View>
          ))}
        </View>

        {tip ? (
          <View style={styles.tip}>
            <Text variant="eyebrow" style={styles.eyebrow}>{text.tipTitle.toUpperCase()}</Text>
            <Text variant="body">{text.tip}</Text>
          </View>
        ) : (
          <View style={styles.offer}>
            <AdMark onLongPress={() => setSheet(true)} />
            <Text variant="subtitle">{text.offerTitle}</Text>
            <Text variant="caption" style={styles.secondary}>{text.offerBody}</Text>
            <Button variant="secondary" onPress={watch} disabled={rewardState.status === 'loading'}>{text.watch}</Button>
          </View>
        )}

        <View style={styles.actions}>
          <Button size="large" onPress={next} disabled={fullState.status === 'loading'}>{text.next}</Button>
          <Button variant="ghost" onPress={() => setTip(false)}>{text.again}</Button>
          <Text variant="caption" style={styles.hint}>{text.nextHint}</Text>
        </View>
        {techMode ? panels : null}
      </ScrollView>

      <TechSheet visible={sheet} onClose={() => setSheet(false)} format={`${adsText.formats.rewarded.title} · ${adsText.formats.interstitial.title}`}>
        {panels}
      </TechSheet>
      <Modal visible={player} animationType="fade" presentationStyle="fullScreen" onRequestClose={() => setPlayer(false)}>
        <SafeAreaProvider>
          {player ? (
            <RewardedPlayer
              text={adsText}
              onState={setRewardState}
              onClose={(granted) => {
                if (granted) setTip(true);
                setPlayer(false);
              }}
            />
          ) : null}
        </SafeAreaProvider>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  result: {
    height: 260,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.photo,
    overflow: 'hidden',
    backgroundColor: colors.waterDark,
  },
  photo: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 260,
  },
  resultShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 22, 40, 0.55)',
  },
  place: {
    fontSize: 88,
    lineHeight: 96,
    fontWeight: '600',
    color: colors.onPhoto,
  },
  onPhoto: {
    color: colors.onPhoto,
  },
  onPhotoSoft: {
    color: 'rgba(255, 255, 255, 0.86)',
    textAlign: 'center',
  },
  table: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.bgCard,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderCyanFaint,
  },
  rowMine: {
    backgroundColor: colors.bgSecondary,
  },
  position: {
    width: 20,
    color: colors.textSecondary,
  },
  name: {
    flex: 1,
  },
  mine: {
    fontWeight: '600',
  },
  secondary: {
    color: colors.textSecondary,
  },
  offer: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.bgCard,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderCyanSoft,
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
  actions: {
    gap: spacing.sm,
  },
  hint: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
