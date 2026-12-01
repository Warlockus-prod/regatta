import { Pressable, StyleSheet, View } from 'react-native';
import { VoxAds } from '../../modules/vox-ads';
import { VoxPrebid } from '../../modules/vox-prebid';
import { Text } from '../design-system/components';
import { colors, radii, spacing } from '../design-system/tokens';
import { AD_SDKS, setAdSdk, useAdSdk } from './sdk';

/** VOX SDK 1 / VOX SDK 2 segmented switch with the native SDK version under it. */
export function SdkSwitch({ label }: { label: string }) {
  const sdk = useAdSdk();
  const version = sdk === 'vox1' ? VoxAds?.sdkVersion : VoxPrebid?.sdkVersion;
  return (
    <View style={styles.wrap}>
      <View style={styles.switch} accessibilityRole="tablist" accessibilityLabel={label}>
        {AD_SDKS.map((id) => (
          <Pressable
            key={id}
            onPress={() => setAdSdk(id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: sdk === id }}
            style={[styles.item, sdk === id && styles.itemActive]}
          >
            <Text variant="subtitle" style={sdk === id ? styles.textActive : styles.text}>
              {id === 'vox1' ? 'VOX SDK 1' : 'VOX SDK 2'}
            </Text>
          </Pressable>
        ))}
      </View>
      {version ? <Text variant="caption" style={styles.text}>{version}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  switch: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radii.control,
    backgroundColor: colors.bgSecondary,
  },
  item: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  itemActive: {
    backgroundColor: colors.accentCyan,
  },
  text: {
    color: colors.textSecondary,
  },
  textActive: {
    color: colors.bgPrimary,
  },
});
