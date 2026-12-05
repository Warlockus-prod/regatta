import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * The Android APK that people download from weektoregatta.com/android (owner 2026-12-05:
 * a page on the site, not Google Play). The file is too large for the image, so it lives on
 * the data volume next to the database: `${REGATTA_DB_DIR}/android/` holds the APKs and
 * `latest.json`, which names the current one. An administrator puts them there
 * (docs/design/mobile/ANDROID.md, "Публикация на сайте"); a new APK needs no site deploy.
 *
 * `latest.json` on the volume:
 *   { "versionCode": 97, "versionName": "1.7.6", "file": "regatta-1.7.6-97.apk",
 *     "size": 123456789, "sha256": "<64 hex>", "certSha256": "<64 hex, optional>" }
 *
 * The app (mobile/src/updates/android-update.ts) reads /android/latest.json and gets
 * versionCode, versionName and an absolute https url of the file.
 */

export const SITE_URL = "https://weektoregatta.com";
export const APK_FILE_PATTERN = /^regatta-\d{1,3}\.\d{1,3}\.\d{1,3}-\d{1,6}\.apk$/;
export const APK_CONTENT_TYPE = "application/vnd.android.package-archive";

export type AndroidRelease = {
  versionCode: number;
  versionName: string;
  file: string;
  size: number;
  sha256: string;
  certSha256: string | null;
};

const HEX64 = /^[0-9a-f]{64}$/;

export function androidDir(): string {
  return path.join(process.env.REGATTA_DB_DIR || "/tmp", "android");
}

/** latest.json from the volume, or null unless every field is sane. */
export function parseAndroidRelease(value: unknown): AndroidRelease | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const { versionCode, versionName, file, size, sha256 } = v;
  if (typeof versionCode !== "number" || !Number.isInteger(versionCode) || versionCode <= 0) return null;
  if (typeof versionName !== "string" || !/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(versionName)) return null;
  if (typeof file !== "string" || !APK_FILE_PATTERN.test(file)) return null;
  if (typeof size !== "number" || !Number.isInteger(size) || size <= 0) return null;
  if (typeof sha256 !== "string" || !HEX64.test(sha256.toLowerCase())) return null;
  const cert = typeof v.certSha256 === "string" ? v.certSha256.toLowerCase().replace(/:/g, "") : null;
  return { versionCode, versionName, file, size, sha256: sha256.toLowerCase(), certSha256: cert && HEX64.test(cert) ? cert : null };
}

/** The current release, only when its file is really there with the stated size. */
export async function readAndroidRelease(dir: string = androidDir()): Promise<AndroidRelease | null> {
  try {
    const release = parseAndroidRelease(JSON.parse(await fs.readFile(path.join(dir, "latest.json"), "utf8")));
    if (!release) return null;
    const stat = await fs.stat(path.join(dir, release.file));
    return stat.isFile() && stat.size === release.size ? release : null;
  } catch {
    return null;
  }
}

export function apkUrl(file: string): string {
  return `${SITE_URL}/android/${file}`;
}

/** What the app's update check reads (extra fields are ignored by older builds). */
export function publicManifest(release: AndroidRelease) {
  return {
    versionCode: release.versionCode,
    versionName: release.versionName,
    url: apkUrl(release.file),
    size: release.size,
    sha256: release.sha256,
  };
}

/** One byte range of a file of `size` bytes, or "invalid" (416), or null for the whole file. */
export function parseRange(header: string | null, size: number): { start: number; end: number } | "invalid" | null {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (match[1] === "" && match[2] === "")) return "invalid";
  let start: number;
  let end: number;
  if (match[1] === "") {
    const suffix = Number(match[2]);
    if (suffix === 0) return "invalid";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) return "invalid";
  return { start, end };
}

/** SHA-256 of a file, for the release script and tests. */
export async function fileSha256(file: string): Promise<string> {
  const hash = createHash("sha256");
  const handle = await fs.open(file, "r");
  try {
    for await (const chunk of handle.createReadStream()) hash.update(chunk as Buffer);
  } finally {
    await handle.close().catch(() => undefined);
  }
  return hash.digest("hex");
}
