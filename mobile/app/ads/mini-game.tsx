import { Stack } from 'expo-router';
import { Image, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { AdSlot } from '../../src/ads/AdSlot';
import { MINI_GAME_TEXT } from '../../src/ads/showcase/content/mini-game';
import { SHOWCASE_SCENES } from '../../src/ads/showcase/scenes';
import { usePicked } from '../../src/ads/showcase/text';
import { useAdsText } from '../../src/ads/strings';
import { placement } from '../../src/ads/vox-placements';
import { Screen, Text } from '../../src/design-system/components';
import { colors, radii, spacing } from '../../src/design-system/tokens';
import { useI18n } from '../../src/i18n/context';

const SCENE = SHOWCASE_SCENES.find((scene) => scene.id === 'miniGame')!;
const PHOTO = require('../../assets/design/hub-menu.jpg');

/**
 * Showcase scene "Mini game": a tactics article with the MRAID game banner (300x600)
 * between paragraphs. A tap expands it to full screen (mraid.expand, VOX SDK 1.4.3).
 */
export default function AdsMiniGameScene() {
  const { tl } = useI18n();
  const text = usePicked(MINI_GAME_TEXT);
  const adsText = useAdsText();
  const { width } = useWindowDimensions();
  return (
    <Screen>
      <Stack.Screen options={{ title: tl(SCENE.title) }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Image source={PHOTO} style={[styles.photo, { width: width - spacing.lg * 2, height: Math.round((width - spacing.lg * 2) / 2) }]} resizeMode="cover" accessibilityIgnoresInvertColors />
        <View style={styles.head}>
          <Text variant="eyebrow" style={styles.eyebrow}>{text.eyebrow.toUpperCase()}</Text>
          <Text variant="title">{text.title}</Text>
        </View>
        <Text variant="body">{text.lead}</Text>
        <View style={styles.game}>
          <Text variant="subtitle" style={styles.center}>{text.gameLabel}</Text>
          <AdSlot placement={placement('mraidGame')} width={width - spacing.lg * 2} text={adsText} variant="showcase" house="race" />
          <Text variant="caption" style={[styles.secondary, styles.center]}>{text.gameHint}</Text>
        </View>
        <Text variant="body">{text.tail}</Text>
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
  photo: {
    borderRadius: radii.photo,
  },
  head: {
    gap: spacing.xs,
  },
  eyebrow: {
    color: colors.eyebrow,
    letterSpacing: 1,
  },
  game: {
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderCyanFaint,
  },
  center: {
    textAlign: 'center',
  },
  secondary: {
    color: colors.textSecondary,
  },
});
