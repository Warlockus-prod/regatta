#!/usr/bin/env node
// Writes latest.json for the Android APK published on weektoregatta.com/android
// (src/lib/android-apk.ts reads it from the data volume; the app's update check reads
// the public part from /android/latest.json).
//
//   node scripts/android-release-manifest.mjs path/to/regatta-1.7.6-97.apk [--out dir]
//
// Version name and code come from the file name, the size and SHA-256 from the file,
// the signing certificate's SHA-256 from `apksigner verify --print-certs` when apksigner
// is on PATH or under $ANDROID_HOME/build-tools. Nothing secret is read or printed.

import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const args = process.argv.slice(2);
const apk = args.find((a) => !a.startsWith('--'));
const outIdx = args.indexOf('--out');
const outDir = outIdx >= 0 ? args[outIdx + 1] : apk ? path.dirname(apk) : '.';
if (!apk) {
  console.error('usage: node scripts/android-release-manifest.mjs <regatta-X.Y.Z-N.apk> [--out dir]');
  process.exit(2);
}

const name = path.basename(apk);
const match = /^regatta-(\d{1,3}\.\d{1,3}\.\d{1,3})-(\d{1,6})\.apk$/.exec(name);
if (!match) {
  console.error(`file name must look like regatta-1.7.6-97.apk, got ${name}`);
  process.exit(2);
}

const sha256 = await new Promise((resolve, reject) => {
  const hash = createHash('sha256');
  createReadStream(apk).on('data', (c) => hash.update(c)).on('end', () => resolve(hash.digest('hex'))).on('error', reject);
});

function apksigner() {
  const home = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (home && existsSync(path.join(home, 'build-tools'))) {
    const versions = readdirSync(path.join(home, 'build-tools')).sort().reverse();
    for (const v of versions) {
      const bin = path.join(home, 'build-tools', v, 'apksigner');
      if (existsSync(bin)) return bin;
    }
  }
  return 'apksigner';
}

let certSha256;
try {
  const out = execFileSync(apksigner(), ['verify', '--print-certs', apk], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  certSha256 = /certificate SHA-256 digest:\s*([0-9a-f]{64})/i.exec(out)?.[1]?.toLowerCase();
} catch {
  console.warn('apksigner not found or the APK is not signed: certSha256 left out');
}

const manifest = {
  versionCode: Number(match[2]),
  versionName: match[1],
  file: name,
  size: statSync(apk).size,
  sha256,
  ...(certSha256 ? { certSha256 } : {}),
};
const target = path.join(outDir, 'latest.json');
writeFileSync(target, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`${target}\n${JSON.stringify(manifest, null, 2)}`);
