import { Stack, router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SdkSwitch } from '../../src/ads/SdkSwitch';
import { AD_FORMATS, AD_FORMAT_ROUTES } from '../../src/ads/formats';
import { sdkAvailable, useAdSdk } from '../../src/ads/sdk';
import { useShowcaseText } from '../../src/ads/showcase/text';
import { useAdsText } from '../../src/ads/strings';
import { Card, Screen, Text } from '../../src/design-system/components';
import { colors, spacing } from '../../src/design-system/tokens';

/**
 * Settings -> Ads -> Format catalogue: the technical side of the showcase. SDK switch
 * (VOX SDK 1 / VOX SDK 2) and the list of ad formats; each opens a simulated app screen
 * with real requests through the selected SDK, place ids and server answers on screen.
 * "In-game" is the bundled 3D yacht scene.
 */
export default function AdsFormatsScreen() {
  const text = useAdsText();
  const showcase = useShowcaseText();
  const sdk = useAdSdk();
  return (
    <Screen>
      <Stack.Screen options={{ title: showcase.hub.catalog }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.intro}>
          <SdkSwitch label={text.sdkLabel} />
          <Text variant="caption" style={styles.secondary}>{sdk === 'vox1' ? text.intro : text.sdk2Note}</Text>
          {sdkAvailable(sdk) ? null : <Text variant="caption" style={styles.warning}>{text.unavailable}</Text>}
        </Card>

        <Text variant="muted" style={styles.sectionLabel}>{text.formatsLabel.toUpperCase()}</Text>
        <View style={styles.list}>
          {AD_FORMATS.map((format) => (
            <Card
              key={format}
              onPress={() => router.push(AD_FORMAT_ROUTES[format])}
              accessibilityLabel={text.formats[format].title}
            >
              <View style={styles.row}>
                <View style={styles.rowText}>
                  <Text variant="subtitle">{text.formats[format].title}</Text>
                  <Text variant="caption" style={styles.secondary}>{text.formats[format].hint}</Text>
                </View>
                <Text variant="accent" style={styles.chevron}>{'>'}</Text>
              </View>
            </Card>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  intro: {
    gap: spacing.sm,
  },
  secondary: {
    color: colors.textSecondary,
  },
  warning: {
    color: colors.warning,
  },
  sectionLabel: {
    letterSpacing: 1,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  chevron: {
    fontSize: 18,
  },
});
