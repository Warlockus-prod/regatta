import { Stack, router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Card, Screen, Text } from '../design-system/components';
import { colors, spacing } from '../design-system/tokens';
import { SdkSwitch } from './SdkSwitch';
import { AD_FORMATS, AD_FORMAT_ROUTES } from './formats';
import { sdkAvailable, useAdSdk } from './sdk';
import { useShowcaseText } from './showcase/text';
import { ViewSwitch } from './showcase/ViewSwitch';
import { useAdsText } from './strings';

/**
 * The technical side of Settings -> Ads: SDK switch (VOX SDK 1 / VOX SDK 2) and the list
 * of ad formats; each opens a simulated app screen with real requests through the
 * selected SDK, place ids and server answers on screen. "In-game" is the bundled 3D
 * yacht scene. It is the Ads tab itself in the technical view and `/ads/formats` from
 * the showcase; the "Technical view" switch at the end leads back to the showcase.
 */
export function FormatCatalog({ title }: { title: string }) {
  const text = useAdsText();
  const showcase = useShowcaseText();
  const sdk = useAdSdk();
  return (
    <Screen>
      <Stack.Screen options={{ title }} />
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

        <Text variant="muted" style={styles.sectionLabel}>{showcase.view.section.toUpperCase()}</Text>
        <Card>
          <ViewSwitch />
        </Card>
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
