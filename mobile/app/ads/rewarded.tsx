import { Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { VoxPrebid } from '../../modules/vox-prebid';
import { RequestPanel, statusFromFailure, type AdRequestState } from '../../src/ads/AdSlot';
import { ensurePrebidStarted, prebidConfigId, sdkAvailable, useAdSdk } from '../../src/ads/sdk';
import { useAdResultReport } from '../../src/ads/measure';
import { REWARDED, RewardedPlayer } from '../../src/ads/RewardedPlayer';
import { useAdsText } from '../../src/ads/strings';
import { Button, Card, Screen, Text } from '../../src/design-system/components';
import { colors, spacing } from '../../src/design-system/tokens';

/**
 * Rewarded video. VOX SDK 1 has no such format: the app plays a full-screen
 * VAST video and grants the reward after REWARD_SECONDS of a loaded ad
 * (closing earlier forfeits it). VOX SDK 2 uses Prebid's rewarded unit and
 * grants the reward on its "user earned reward" event.
 */
export default function AdsRewardedScreen() {
  const text = useAdsText();
  const sdk = useAdSdk();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<AdRequestState>({ status: 'idle' });
  const [rewards, setRewards] = useState(0);
  const startedAt = useRef(0);
  useAdResultReport(REWARDED, sdk, state, { bridge: sdkAvailable(sdk) });

  const watch = () => {
    if (sdk === 'vox1') return setOpen(true);
    const prebid = VoxPrebid;
    if (!prebid) return setState({ status: 'error', detail: text.unavailable });
    startedAt.current = Date.now();
    setState({ status: 'loading' });
    ensurePrebidStarted()
      .then(() => prebid.showRewarded(prebidConfigId(REWARDED)))
      .then(
        (result) => {
          setState({ status: result.shown ? 'loaded' : 'noFill', ms: Date.now() - startedAt.current });
          if (result.rewarded) setRewards((count) => count + 1);
        },
        (error: unknown) => {
          const message = error instanceof Error ? error.message : String(error);
          setState({ status: statusFromFailure(message), ms: Date.now() - startedAt.current, detail: message });
        },
      );
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: text.formats.rewarded.title }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.offer}>
          <Text variant="subtitle">{text.rewarded.offer}</Text>
          <Text variant="caption" style={styles.secondary}>{text.rewarded.offerHint}</Text>
          <Button onPress={watch} disabled={state.status === 'loading'}>{text.rewarded.watch}</Button>
          {rewards > 0 ? <Text variant="accent">{`${text.rewarded.granted} (${rewards})`}</Text> : null}
        </Card>
        <RequestPanel sdk={sdk} placement={REWARDED} state={state} text={text} />
        <Text variant="caption" style={styles.secondary}>{sdk === 'vox1' ? text.rewarded.sdkNote : text.rewarded.sdk2Note}</Text>
      </ScrollView>
      <Modal visible={open} animationType="fade" presentationStyle="fullScreen" onRequestClose={() => setOpen(false)}>
        {/* A Modal is its own native root and needs its own safe-area provider. */}
        <SafeAreaProvider>
          {open ? (
            <RewardedPlayer
              text={text}
              onState={setState}
              onClose={(granted) => {
                if (granted) setRewards((count) => count + 1);
                setOpen(false);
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
  offer: {
    gap: spacing.md,
  },
  secondary: {
    color: colors.textSecondary,
  },
});
