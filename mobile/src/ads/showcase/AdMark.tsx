import { Pressable, StyleSheet } from 'react-native';
import { Text } from '../../design-system/components';
import { colors, radii, spacing } from '../../design-system/tokens';
import { useShowcaseText } from './text';

/**
 * The only thing a showcase ad place says about itself: a small «Ad» mark. A long press
 * opens the technical sheet (SDK, place id, server answer), which regular screens never show.
 */
export function AdMark({ onLongPress, tone = 'paper' }: { onLongPress: () => void; tone?: 'paper' | 'photo' }) {
  const text = useShowcaseText();
  return (
    <Pressable
      onLongPress={onLongPress}
      delayLongPress={450}
      accessibilityRole="button"
      accessibilityLabel={text.mark}
      accessibilityHint={text.markHint}
      hitSlop={{ top: 14, bottom: 14, left: 8, right: 24 }}
      style={[styles.mark, tone === 'photo' ? styles.photo : styles.paper]}
    >
      <Text variant="caption" style={[styles.label, tone === 'photo' ? styles.photoText : styles.paperText]} maxFontSizeMultiplier={1.4}>
        {text.mark}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mark: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  paper: {
    backgroundColor: colors.bgSecondary,
  },
  photo: {
    backgroundColor: 'rgba(10, 22, 40, 0.55)',
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.4,
  },
  paperText: {
    color: colors.textSecondary,
  },
  photoText: {
    color: colors.onPhoto,
  },
});
