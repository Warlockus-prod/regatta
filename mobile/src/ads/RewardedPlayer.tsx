import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { VoxAdView } from '../../modules/vox-ads';
import { Text } from '../design-system/components';
import { colors, radii, spacing } from '../design-system/tokens';
import { AnalyticsEvent } from '../analytics/events';
import { useAnalytics } from '../analytics/use-analytics';
import { useI18n } from '../i18n/context';
import { statusFromFailure, type AdRequestState } from './AdSlot';
import type { AdsText } from './strings';
import { VOX_APP_PAGE_URL, placement } from './vox-placements';

export const REWARDED = placement('rewarded');
/** Countdown shown while the video plays; the reward itself comes from VOX SDK's completion event (1.4.0). */
export const REWARD_SECONDS = 15;

/**
 * Full-screen rewarded video for VOX SDK 1, which has no rewarded format of its own: a
 * VAST 9:16 video with a countdown; `onClose(true)` only after the SDK's completion event.
 * Render it inside a Modal with its own SafeAreaProvider.
 */
export function RewardedPlayer({
  text,
  onState,
  onClose,
}: {
  text: AdsText;
  onState: (state: AdRequestState) => void;
  onClose: (granted: boolean) => void;
}) {
  const { lang } = useI18n();
  const { width, height } = useWindowDimensions();
  const videoWidth = Math.min(width, Math.round(((height - 160) * 9) / 16));
  const videoHeight = Math.round((videoWidth * 16) / 9);
  const [left, setLeft] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [completed, setCompleted] = useState(false);
  const startedAt = useRef(Date.now());
  const { capture } = useAnalytics();

  useEffect(() => {
    onState({ status: VoxAdView ? 'loading' : 'idle' });
  }, [onState]);

  // Measured once per video: the SDK's completion event gave the reward (the request itself is
  // reported as ad_result by the screen that holds its state).
  useEffect(() => {
    if (completed) capture(AnalyticsEvent.AdRewardGranted, { ad_place: REWARDED.key, ad_sdk: 'vox1' });
  }, [capture, completed]);

  useEffect(() => {
    if (left === null || left <= 0) return;
    const timer = setTimeout(() => setLeft((value) => (value === null ? null : value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  // The reward needs the SDK's completion event (the video watched to the end), not just the countdown.
  const granted = completed;
  const headline = granted
    ? text.rewarded.granted
    : left !== null
      ? text.rewarded.countdown.replace('{n}', String(left))
      : failed
        ? text.status.noFill
        : text.status.loading;

  return (
    <SafeAreaView style={styles.player} edges={['top', 'bottom']}>
      <View style={styles.playerBar}>
        <Text variant="subtitle" style={granted ? styles.grantedText : styles.playerText}>{headline}</Text>
        <Pressable
          onPress={() => onClose(granted)}
          accessibilityRole="button"
          accessibilityLabel={granted ? text.close : text.rewarded.forfeit}
          style={styles.closeButton}
          hitSlop={8}
        >
          <Text variant="accent">{granted ? text.close : text.rewarded.forfeit}</Text>
        </Pressable>
      </View>
      <View style={styles.stage}>
        <View style={[styles.video, { width: videoWidth, height: videoHeight }]}>
          {VoxAdView ? (
            <VoxAdView
              style={{ width: videoWidth, height: videoHeight }}
              placeId={REWARDED.placeId}
              kind="video"
              pageUrl={VOX_APP_PAGE_URL}
              language={lang}
              closeButtonDelay={REWARD_SECONDS}
              onAdLoaded={() => {
                onState({ status: 'loaded', ms: Date.now() - startedAt.current });
                setLeft(REWARD_SECONDS);
              }}
              onAdCompleted={() => setCompleted(true)}
              onAdFailed={(event) => {
                const message = event.nativeEvent.message;
                onState({ status: statusFromFailure(message), ms: Date.now() - startedAt.current, detail: message });
                setFailed(true);
              }}
            />
          ) : null}
          {failed || !VoxAdView ? (
            <View style={[StyleSheet.absoluteFill, styles.emptyFrame]} pointerEvents="none">
              <Text variant="caption" style={styles.playerText}>{`VAST 9:16 · ${text.status.noFill}`}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  player: {
    flex: 1,
    backgroundColor: '#000000',
  },
  playerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    minHeight: 56,
    gap: spacing.md,
  },
  playerText: {
    color: '#ffffff',
    flexShrink: 1,
  },
  grantedText: {
    color: colors.success,
    flexShrink: 1,
  },
  closeButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  video: {
    borderRadius: radii.md,
    overflow: 'hidden',
    backgroundColor: '#111111',
  },
  emptyFrame: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.4)',
    borderRadius: radii.md,
  },
});
