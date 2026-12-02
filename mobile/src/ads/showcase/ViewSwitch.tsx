import { StyleSheet, Switch, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '../../design-system/components';
import { colors, spacing } from '../../design-system/tokens';
import { setTechMode, useTechMode } from './tech-mode';
import { useShowcaseText } from './text';

/**
 * The "Technical view" switch: on, the Ads tab opens the format catalogue and showcase
 * places show their requests; off, the showcase. The same row sits at the end of the
 * showcase, at the end of the catalogue and in the technical sheet.
 */
export function ViewSwitch({ style }: { style?: StyleProp<ViewStyle> }) {
  const text = useShowcaseText();
  const technical = useTechMode();
  return (
    <View style={[styles.row, style]}>
      <View style={styles.text}>
        <Text variant="body">{text.view.title}</Text>
        <Text variant="caption" style={styles.secondary}>{technical ? text.view.onHint : text.view.offHint}</Text>
      </View>
      <Switch
        value={technical}
        onValueChange={setTechMode}
        accessibilityLabel={text.view.title}
        trackColor={{ true: colors.accentCyan, false: colors.bgSecondary }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  secondary: {
    color: colors.textSecondary,
  },
});
