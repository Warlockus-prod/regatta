import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../../design-system/components';
import { colors, radii, spacing } from '../../design-system/tokens';
import { SdkSwitch } from '../SdkSwitch';
import { sdkAvailable, useAdSdk } from '../sdk';
import { useAdsText } from '../strings';
import { VOX_APP_BUNDLE_ID } from '../vox-placements';
import { setTechMode, useTechMode } from './tech-mode';
import { useShowcaseText } from './text';

/**
 * Bottom sheet with the technical side of one showcase scene: the SDK switch, the
 * request panels of its ad places (children), the technical-mode toggle and a way to
 * the format catalogue. Opened by a long press on an «Ad» mark.
 */
export function TechSheet({
  visible,
  onClose,
  format,
  house = false,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  /** Format name shown under the title, for example "300x250". */
  format: string;
  /** True when the place shows our own ad because the server returned none. */
  house?: boolean;
  children?: ReactNode;
}) {
  const text = useShowcaseText();
  const adsText = useAdsText();
  const sdk = useAdSdk();
  const techMode = useTechMode();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel={adsText.close} />
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.handle} />
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text variant="subtitle">{text.sheet.title}</Text>
                <Text variant="caption" style={styles.secondary}>{`${format} · ${text.sheet.app} ${VOX_APP_BUNDLE_ID}`}</Text>
              </View>
              <Pressable onPress={onClose} accessibilityRole="button" style={styles.close} hitSlop={8}>
                <Text variant="accent">{adsText.close}</Text>
              </Pressable>
            </View>
            <Text variant="caption" style={styles.secondary}>{text.sheet.note}</Text>
            <SdkSwitch label={adsText.sdkLabel} />
            {sdkAvailable(sdk) ? null : <Text variant="caption" style={styles.warning}>{adsText.unavailable}</Text>}
            {house ? <Text variant="caption" style={styles.secondary}>{text.sheet.house}</Text> : null}
            {children}
            <View style={styles.toggle}>
              <View style={styles.headerText}>
                <Text variant="body">{text.sheet.techMode}</Text>
                <Text variant="caption" style={styles.secondary}>{text.sheet.techModeHint}</Text>
              </View>
              <Switch
                value={techMode}
                onValueChange={setTechMode}
                accessibilityLabel={text.sheet.techMode}
                trackColor={{ true: colors.accentCyan, false: colors.bgSecondary }}
              />
            </View>
            <Pressable
              onPress={() => {
                onClose();
                router.push('/ads/formats');
              }}
              accessibilityRole="link"
              style={styles.link}
            >
              <Text variant="accent">{`${text.hub.catalog} >`}</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 22, 40, 0.4)',
  },
  sheet: {
    maxHeight: '82%',
    backgroundColor: colors.bgPrimary,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.borderCyanStrong,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  close: {
    minHeight: 44,
    justifyContent: 'center',
  },
  secondary: {
    color: colors.textSecondary,
  },
  warning: {
    color: colors.warning,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
  },
});
