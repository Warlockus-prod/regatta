// Contract: latest.json on the data volume becomes a release only when every field is
// sane and the named file is really there with the stated size; the public manifest
// gives the app an absolute https url; byte ranges follow RFC 9110 (one range, suffix
// ranges, 416 for an unsatisfiable start).

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import {
  APK_FILE_PATTERN,
  fileSha256,
  parseAndroidRelease,
  parseRange,
  publicManifest,
  readAndroidRelease,
} from './android-apk';

const SHA = 'a'.repeat(64);
const GOOD = { versionCode: 97, versionName: '1.7.6', file: 'regatta-1.7.6-97.apk', size: 10, sha256: SHA };

describe('parseAndroidRelease', () => {
  it('accepts a sane manifest and normalises the certificate fingerprint', () => {
    const cert = 'AB:'.repeat(31) + 'AB';
    expect(parseAndroidRelease({ ...GOOD, sha256: SHA.toUpperCase(), certSha256: cert })).toEqual({
      ...GOOD,
      certSha256: 'ab'.repeat(32),
    });
    expect(parseAndroidRelease(GOOD)?.certSha256).toBeNull();
    expect(parseAndroidRelease({ ...GOOD, certSha256: 'nope' })?.certSha256).toBeNull();
  });

  it('rejects anything off', () => {
    for (const bad of [
      null,
      'x',
      { ...GOOD, versionCode: 0 },
      { ...GOOD, versionCode: 9.5 },
      { ...GOOD, versionName: '1.7' },
      { ...GOOD, file: '../etc/passwd' },
      { ...GOOD, file: 'regatta-1.7.6-97.apk/../x' },
      { ...GOOD, size: -1 },
      { ...GOOD, sha256: 'z'.repeat(64) },
    ]) {
      expect(parseAndroidRelease(bad)).toBeNull();
    }
  });

  it('only matches plain file names', () => {
    expect(APK_FILE_PATTERN.test('regatta-1.7.6-97.apk')).toBe(true);
    expect(APK_FILE_PATTERN.test('regatta-1.7.6-97.apk.tmp')).toBe(false);
    expect(APK_FILE_PATTERN.test('x/regatta-1.7.6-97.apk')).toBe(false);
  });
});

describe('readAndroidRelease', () => {
  let dir = '';
  beforeAll(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'regatta-android-'));
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('needs the file with the stated size', async () => {
    expect(await readAndroidRelease(dir)).toBeNull();
    writeFileSync(path.join(dir, 'latest.json'), JSON.stringify(GOOD));
    expect(await readAndroidRelease(dir)).toBeNull();
    writeFileSync(path.join(dir, GOOD.file), '123456789');
    expect(await readAndroidRelease(dir)).toBeNull();
    writeFileSync(path.join(dir, GOOD.file), '0123456789');
    expect(await readAndroidRelease(dir)).toMatchObject({ file: GOOD.file, size: 10 });
    writeFileSync(path.join(dir, 'latest.json'), '{broken');
    expect(await readAndroidRelease(dir)).toBeNull();
  });

  it('hashes a file', async () => {
    writeFileSync(path.join(dir, 'h.bin'), 'hello');
    expect(await fileSha256(path.join(dir, 'h.bin'))).toBe(createHash('sha256').update('hello').digest('hex'));
  });
});

describe('publicManifest', () => {
  it('gives the app versionCode, versionName and an absolute https url', () => {
    const m = publicManifest({ ...GOOD, certSha256: null });
    expect(m).toEqual({ versionCode: 97, versionName: '1.7.6', url: 'https://weektoregatta.com/android/regatta-1.7.6-97.apk', size: 10, sha256: SHA });
  });
});

describe('parseRange', () => {
  it('reads one range, open ranges and suffix ranges', () => {
    expect(parseRange(null, 100)).toBeNull();
    expect(parseRange('bytes=0-9', 100)).toEqual({ start: 0, end: 9 });
    expect(parseRange('bytes=90-', 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange('bytes=90-500', 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange('bytes=-10', 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange('bytes=-500', 100)).toEqual({ start: 0, end: 99 });
  });

  it('rejects what it cannot serve', () => {
    for (const h of ['bytes=100-', 'bytes=5-1', 'bytes=-0', 'bytes=-', 'bytes=0-1,5-6', 'items=0-1']) {
      expect(parseRange(h, 100)).toBe('invalid');
    }
  });
});
