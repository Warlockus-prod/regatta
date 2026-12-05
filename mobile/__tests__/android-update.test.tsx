import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render } from '@testing-library/react-native';
import { Alert, Linking, Platform } from 'react-native';
import {
  REMIND_AFTER_MS,
  UPDATE_DISMISSED_KEY,
  UPDATE_MANIFEST_URL,
  fetchUpdateManifest,
  parseUpdateManifest,
  readDismissed,
  rememberDismissed,
  shouldOffer,
} from '../src/updates/android-update';
import { AndroidUpdateCheck } from '../src/updates/AndroidUpdateCheck';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockCapture = jest.fn();
jest.mock('../src/analytics/use-analytics', () => ({ useAnalytics: () => ({ capture: mockCapture }) }));
jest.mock('../src/i18n/context', () => ({ useI18n: () => ({ tl: (text: { en: string }) => text.en }) }));
jest.mock('expo-application', () => ({ nativeBuildVersion: '97', nativeApplicationVersion: '1.7.6' }));

const MANIFEST = { versionCode: 98, versionName: '1.7.7', url: 'https://weektoregatta.com/android/regatta-1.7.7-98.apk' };
const json = (body: unknown, ok = true) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;

describe('Android APK update manifest', () => {
  it('takes only a whole versionCode, a plain version name and an https download', () => {
    expect(parseUpdateManifest(MANIFEST)).toEqual(MANIFEST);
    expect(parseUpdateManifest({ ...MANIFEST, url: 'http://weektoregatta.com/a.apk' })).toBeNull();
    expect(parseUpdateManifest({ ...MANIFEST, url: 'javascript:alert(1)' })).toBeNull();
    expect(parseUpdateManifest({ ...MANIFEST, versionCode: 98.5 })).toBeNull();
    expect(parseUpdateManifest({ ...MANIFEST, versionName: '<b>1.7.7</b>' })).toBeNull();
    expect(parseUpdateManifest(null)).toBeNull();
  });

  it('offers a newer build, and the same build again only after the pause', () => {
    const now = 1_000_000_000;
    expect(shouldOffer(MANIFEST, 97, null, now)).toBe(true);
    expect(shouldOffer(MANIFEST, 98, null, now)).toBe(false);
    expect(shouldOffer(MANIFEST, Number('?'), null, now)).toBe(false);
    expect(shouldOffer(MANIFEST, 97, { versionCode: 98, at: now - 1000 }, now)).toBe(false);
    expect(shouldOffer(MANIFEST, 97, { versionCode: 98, at: now - REMIND_AFTER_MS }, now)).toBe(true);
    expect(shouldOffer({ ...MANIFEST, versionCode: 99 }, 97, { versionCode: 98, at: now }, now)).toBe(true);
  });

  it('reads the site manifest and treats any failure as no update', async () => {
    const seen: string[] = [];
    const fetcher = (async (url: string) => { seen.push(url); return { ok: true, json: async () => MANIFEST }; }) as unknown as typeof fetch;
    await expect(fetchUpdateManifest(fetcher)).resolves.toEqual(MANIFEST);
    expect(seen).toEqual([UPDATE_MANIFEST_URL]);
    await expect(fetchUpdateManifest(json(MANIFEST, false))).resolves.toBeNull();
    await expect(fetchUpdateManifest((async () => { throw new Error('offline'); }) as unknown as typeof fetch)).resolves.toBeNull();
  });

  it('remembers "Later" under its own regatta. key', async () => {
    await rememberDismissed(98, 5);
    expect(UPDATE_DISMISSED_KEY.startsWith('regatta.')).toBe(true);
    await expect(readDismissed()).resolves.toEqual({ versionCode: 98, at: 5 });
    await AsyncStorage.setItem(UPDATE_DISMISSED_KEY, 'not json');
    await expect(readDismissed()).resolves.toBeNull();
  });
});

describe('AndroidUpdateCheck', () => {
  const originalOS = Platform.OS;
  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  async function mount(os: 'ios' | 'android') {
    Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
    const fetchMock = jest.fn(async () => ({ ok: true, json: async () => MANIFEST }));
    (globalThis as { fetch: unknown }).fetch = fetchMock;
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    jest.useFakeTimers();
    render(<AndroidUpdateCheck />);
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    jest.useRealTimers();
    await act(async () => {
      await new Promise((resolve) => setImmediate(resolve));
    });
    return { fetchMock, alert };
  }

  // iOS first: the check runs once per launch (module state), and iOS never starts it.
  it('asks nothing on iOS', async () => {
    const { fetchMock, alert } = await mount('ios');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
  });

  it('offers the newer APK on Android and opens its download', async () => {
    await AsyncStorage.removeItem(UPDATE_DISMISSED_KEY);
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const { alert } = await mount('android');
    expect(alert).toHaveBeenCalledTimes(1);
    expect(mockCapture).toHaveBeenCalledWith('app_update_offered', { update_from: 97, update_to: 98 });
    const buttons = alert.mock.calls[0][2] as { onPress: () => void }[];
    buttons[1].onPress();
    expect(open).toHaveBeenCalledWith(MANIFEST.url);
    expect(mockCapture).toHaveBeenCalledWith('app_update_opened', { update_from: 97, update_to: 98 });
  });

});
