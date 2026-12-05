import { readAndroidRelease } from "@/lib/android-apk";
import AndroidDownload from "./AndroidDownload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * /android: download page of the Android APK (owner 2026-12-05). The release comes from
 * the data volume at request time (src/lib/android-apk.ts), so a new APK shows up here
 * without a deploy; with no published file the page says it is coming.
 */
export default async function AndroidPage() {
  const release = await readAndroidRelease();
  return <AndroidDownload release={release ? { versionName: release.versionName, versionCode: release.versionCode, file: release.file, size: release.size, sha256: release.sha256, certSha256: release.certSha256 } : null} />;
}
