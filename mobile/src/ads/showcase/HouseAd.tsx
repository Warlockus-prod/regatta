import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { Text } from '../../design-system/components';
import { colors, radii, spacing } from '../../design-system/tokens';
import { useShowcaseText } from './text';

export type HouseAdKind = 'course' | 'race' | 'spots';

const HOUSE: Record<HouseAdKind, { route: Href; image: ImageSourcePropType }> = {
  course: { route: '/bootcamp', image: require('../../../assets/design/course-basics.jpg') },
  race: { route: '/race', image: require('../../../assets/design/race-card.jpg') },
  spots: { route: '/spots', image: require('../../../assets/ads/gocek-bay.jpg') },
};

/**
 * Our own ad for a place the server left empty (204, no fill, or no SDK in this build),
 * so a screenshot never shows an empty frame. It promotes a part of the app and opens it.
 * The layout follows the place: a strip (320x50), a card (300x250), a wide frame (16:9)
 * or a tall poster (300x600).
 */
export function HouseAd({ kind, width, height }: { kind: HouseAdKind; width: number; height: number }) {
  const text = useShowcaseText();
  const copy = text.house[kind];
  const { route, image } = HOUSE[kind];
  const open = () => router.push(route);
  const ratio = height / width;
  const label = `${copy.title}. ${copy.body}`;

  if (height <= 100) {
    return (
      <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={label} style={[styles.strip, { width, height }]}>
        <Image source={image} style={[styles.stripImage, { width: height, height }]} resizeMode="cover" />
        <View style={styles.stripText}>
          <Text variant="caption" style={styles.stripTitle} numberOfLines={1} maxFontSizeMultiplier={1.2}>{copy.title}</Text>
          <Text variant="caption" style={styles.stripBody} numberOfLines={1} maxFontSizeMultiplier={1.2}>{copy.body}</Text>
        </View>
        <Text variant="accent" style={styles.stripCta} maxFontSizeMultiplier={1.2}>{copy.cta}</Text>
      </Pressable>
    );
  }

  if (ratio < 0.7 || ratio >= 1.4) {
    const tall = ratio >= 1.4;
    return (
      <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={label} style={[styles.poster, { width, height }]}>
        <Image source={image} style={[styles.posterImage, { width, height }]} resizeMode="cover" />
        <LinearGradient
          colors={['rgba(10, 22, 40, 0)', 'rgba(10, 22, 40, 0.78)']}
          style={[styles.posterShade, { height: tall ? height * 0.55 : height * 0.75 }]}
        />
        <View style={styles.posterText}>
          <Text variant={tall ? 'title' : 'subtitle'} style={styles.onPhoto}>{copy.title}</Text>
          <Text variant="body" style={styles.onPhotoSoft} numberOfLines={2}>{copy.body}</Text>
          <View style={styles.cta}>
            <Text variant="subtitle" style={styles.ctaText}>{copy.cta}</Text>
          </View>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={label} style={[styles.card, { width, height }]}>
      <Image source={image} style={{ width, height: Math.round(height * 0.52) }} resizeMode="cover" />
      <View style={styles.cardText}>
        <Text variant="subtitle" numberOfLines={1}>{copy.title}</Text>
        <Text variant="caption" style={styles.secondary} numberOfLines={2}>{copy.body}</Text>
        <View style={[styles.cta, styles.cardCta]}>
          <Text variant="subtitle" style={styles.ctaText}>{copy.cta}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingRight: spacing.md,
    backgroundColor: colors.bgCard,
    overflow: 'hidden',
  },
  stripImage: {
    borderTopLeftRadius: radii.sm,
    borderBottomLeftRadius: radii.sm,
  },
  stripText: {
    flex: 1,
    minWidth: 0,
  },
  stripTitle: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  stripBody: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  stripCta: {
    fontSize: 14,
  },
  poster: {
    justifyContent: 'flex-end',
    overflow: 'hidden',
    backgroundColor: colors.waterDark,
  },
  posterImage: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  posterShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  posterText: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  onPhoto: {
    color: colors.onPhoto,
  },
  onPhotoSoft: {
    color: 'rgba(255, 255, 255, 0.86)',
  },
  cta: {
    alignSelf: 'flex-start',
    minHeight: 40,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    borderRadius: radii.control,
    backgroundColor: colors.accentCyan,
  },
  ctaText: {
    color: colors.onPhoto,
  },
  card: {
    overflow: 'hidden',
    backgroundColor: colors.bgCard,
  },
  cardText: {
    flex: 1,
    padding: spacing.md,
    gap: 2,
  },
  cardCta: {
    marginTop: 'auto',
  },
  secondary: {
    color: colors.textSecondary,
  },
});
