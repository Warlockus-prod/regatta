import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { VoxNativeAd, VoxNativeAdContainer } from '../../../modules/vox-ads';
import { Text } from '../../design-system/components';
import { colors, radii, spacing } from '../../design-system/tokens';
import { RequestPanel } from '../AdSlot';
import { useAdsText } from '../strings';
import { useNativeAd } from '../useNativeAd';
import { placement } from '../vox-placements';
import { AdMark } from './AdMark';
import { HouseAd, type HouseAdKind } from './HouseAd';
import { TechSheet } from './TechSheet';
import { useTechMode } from './tech-mode';

const NATIVE = placement('native');

/**
 * A native ad drawn as one of the feed's own cards: the «Ad» mark, the advertiser, the
 * main image, the headline and the button from the SDK. When the place stays empty the
 * card shows our own ad of the same size, so the feed keeps its rhythm.
 */
export function NativeAdCard({ width, house = 'course' }: { width: number; house?: HouseAdKind }) {
  const adsText = useAdsText();
  const techMode = useTechMode();
  const { ad, state, reload, open } = useNativeAd(NATIVE);
  const [sheet, setSheet] = useState(false);
  const empty = !ad || !VoxNativeAdContainer;
  const imageHeight = Math.round((width * NATIVE.height) / NATIVE.width);
  const request = <RequestPanel sdk="vox1" placement={NATIVE} state={state} text={adsText} onReload={VoxNativeAd ? reload : undefined} />;

  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <View style={styles.markRow}>
          <AdMark onLongPress={() => setSheet(true)} />
          {ad?.advertiser ? <Text variant="caption" style={styles.secondary} numberOfLines={1}>{ad.advertiser}</Text> : null}
        </View>
        {!empty && ad && VoxNativeAdContainer ? (
          <VoxNativeAdContainer handle={ad.handle} style={styles.native}>
            <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={ad.title || ad.advertiser} style={styles.inner}>
              {ad.mainImageUrl ? (
                <Image source={{ uri: ad.mainImageUrl }} style={{ width, height: imageHeight }} resizeMode="cover" accessibilityIgnoresInvertColors />
              ) : null}
              <View style={styles.body}>
                <View style={styles.titleRow}>
                  {ad.iconUrl ? <Image source={{ uri: ad.iconUrl }} style={styles.icon} accessibilityIgnoresInvertColors /> : null}
                  <Text variant="subtitle" style={styles.title}>{ad.title || ad.advertiser}</Text>
                </View>
                <View style={styles.cta}>
                  <Text variant="subtitle" style={styles.ctaText}>{ad.callToAction || adsText.native.defaultCta}</Text>
                </View>
              </View>
            </Pressable>
          </VoxNativeAdContainer>
        ) : (
          <HouseAd kind={house} width={width} height={Math.round(width * 0.78)} />
        )}
      </View>
      {techMode ? request : null}
      <TechSheet visible={sheet} onClose={() => setSheet(false)} format="Native 1200x628" house={empty && state.status !== 'loading'}>
        {request}
      </TechSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  card: {
    borderRadius: radii.card,
    overflow: 'hidden',
    backgroundColor: colors.bgCard,
  },
  markRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  secondary: {
    flex: 1,
    color: colors.textSecondary,
  },
  native: {
    overflow: 'hidden',
  },
  inner: {
    gap: 0,
  },
  body: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
  },
  title: {
    flex: 1,
  },
  cta: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radii.control,
    backgroundColor: colors.accentCyan,
  },
  ctaText: {
    color: colors.onPhoto,
  },
});
