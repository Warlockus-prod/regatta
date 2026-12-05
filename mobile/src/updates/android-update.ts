import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Update check for the Android APK that people install as a file (no Google Play), which
 * nothing else updates. The site publishes the newest APK in a small manifest; when its
 * versionCode is above this build's, the app offers the download. "Later" waits
 * REMIND_AFTER_MS before the same version is offered again. A missing or broken manifest
 * means no offer: the check never blocks or breaks the app.
 */
export const UPDATE_MANIFEST_URL = 'https://weektoregatta.com/android/latest.json';
export const UPDATE_DISMISSED_KEY = 'regatta.update.dismissed.v1';
export const REMIND_AFTER_MS = 3 * 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

export type UpdateManifest = { versionCode: number; versionName: string; url: string };
type Dismissed = { versionCode: number; at: number };

/** The manifest, or null unless it names a whole versionCode, a version name and an https download. */
export function parseUpdateManifest(value: unknown): UpdateManifest | null {
  if (!value || typeof value !== 'object') return null;
  const { versionCode, versionName, url } = value as Record<string, unknown>;
  if (typeof versionCode !== 'number' || !Number.isInteger(versionCode) || versionCode <= 0) return null;
  if (typeof versionName !== 'string' || !/^[0-9A-Za-z.() -]{1,32}$/.test(versionName)) return null;
  if (typeof url !== 'string' || !/^https:\/\/[^\s]+$/.test(url)) return null;
  return { versionCode, versionName, url };
}

/** Offer the manifest's APK only when it is newer and was not put off recently. */
export function shouldOffer(manifest: UpdateManifest, currentCode: number, dismissed: Dismissed | null, now: number): boolean {
  if (!Number.isFinite(currentCode) || manifest.versionCode <= currentCode) return false;
  if (dismissed && dismissed.versionCode === manifest.versionCode && now - dismissed.at < REMIND_AFTER_MS) return false;
  return true;
}

export async function readDismissed(): Promise<Dismissed | null> {
  try {
    const raw = await AsyncStorage.getItem(UPDATE_DISMISSED_KEY);
    const value = raw ? (JSON.parse(raw) as Partial<Dismissed>) : null;
    return value && typeof value.versionCode === 'number' && typeof value.at === 'number' ? { versionCode: value.versionCode, at: value.at } : null;
  } catch {
    return null;
  }
}

export async function rememberDismissed(versionCode: number, now: number): Promise<void> {
  try {
    await AsyncStorage.setItem(UPDATE_DISMISSED_KEY, JSON.stringify({ versionCode, at: now }));
  } catch {
    /* a lost "Later" only means the offer comes back next launch */
  }
}

export async function fetchUpdateManifest(fetcher: typeof fetch = fetch): Promise<UpdateManifest | null> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), FETCH_TIMEOUT_MS);
  try {
    const answer = await fetcher(UPDATE_MANIFEST_URL, { headers: { Accept: 'application/json' }, signal: abort.signal });
    if (!answer.ok) return null;
    return parseUpdateManifest(await answer.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
