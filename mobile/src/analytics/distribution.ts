import { Platform } from 'react-native';

/**
 * Where this install came from, attached to every analytics event as `app_distribution`
 * (with `app_platform`), so PostHog can split the App Store build from the Android APK
 * that people install as a file. iOS builds are App Store or TestFlight ("app-store");
 * Android builds are the sideloaded APK ("android-apk") until a Google Play build sets
 * EXPO_PUBLIC_APP_DISTRIBUTION=google-play at build time.
 */
export function appDistribution(
  platform: string = Platform.OS,
  override: string | undefined = process.env.EXPO_PUBLIC_APP_DISTRIBUTION,
): string {
  const named = override?.trim().toLowerCase();
  if (named && /^[a-z0-9-]{2,32}$/.test(named)) return named;
  if (platform === 'ios') return 'app-store';
  if (platform === 'android') return 'android-apk';
  return platform;
}
