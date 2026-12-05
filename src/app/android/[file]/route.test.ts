// Contract: /android/latest.json serves the public manifest only when the volume holds a
// sane release; /android/<apk> serves only names of the exact release shape, with byte
// ranges (206, 416); a download that starts at byte 0 is counted once as
// `android.download`, a resumed range or a HEAD is not.

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const mocks = vi.hoisted(() => ({ db: { insertEvent: vi.fn() } }));
vi.mock('@/lib/db', () => mocks.db);

import { GET, HEAD } from './route';

const FILE = 'regatta-1.7.6-97.apk';
const BODY = '0123456789';
let root = '';

const ctx = (file: string) => ({ params: Promise.resolve({ file }) });
const req = (file: string, headers: Record<string, string> = {}, method = 'GET') =>
  new Request(`http://localhost/android/${file}`, { method, headers });

beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), 'regatta-android-route-'));
  process.env.REGATTA_DB_DIR = root;
  mkdirSync(path.join(root, 'android'));
  writeFileSync(path.join(root, 'secret.txt'), 'no');
});

afterAll(() => {
  delete process.env.REGATTA_DB_DIR;
  rmSync(root, { recursive: true, force: true });
});

beforeEach(() => mocks.db.insertEvent.mockReset());

describe('/android/latest.json', () => {
  it('is 404 until a release is published, then the public manifest', async () => {
    expect((await GET(req('latest.json'), ctx('latest.json'))).status).toBe(404);
    writeFileSync(path.join(root, 'android', FILE), BODY);
    writeFileSync(
      path.join(root, 'android', 'latest.json'),
      JSON.stringify({ versionCode: 97, versionName: '1.7.6', file: FILE, size: BODY.length, sha256: 'b'.repeat(64), certSha256: 'c'.repeat(64) }),
    );
    const res = await GET(req('latest.json'), ctx('latest.json'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      versionCode: 97,
      versionName: '1.7.6',
      url: `https://weektoregatta.com/android/${FILE}`,
      size: BODY.length,
      sha256: 'b'.repeat(64),
    });
  });
});

describe('/android/<apk>', () => {
  it('serves the file as an APK and counts the download', async () => {
    const res = await GET(req(FILE, { 'user-agent': 'Mozilla/5.0 (Linux; Android 14)', 'cf-ipcountry': 'pl', cookie: 'regatta_sid=abcdefgh123' }), ctx(FILE));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/vnd.android.package-archive');
    expect(res.headers.get('content-length')).toBe(String(BODY.length));
    expect(res.headers.get('accept-ranges')).toBe('bytes');
    expect(res.headers.get('content-disposition')).toContain(FILE);
    expect(await res.text()).toBe(BODY);
    expect(mocks.db.insertEvent).toHaveBeenCalledTimes(1);
    expect(mocks.db.insertEvent.mock.calls[0][0]).toMatchObject({
      evt: 'android.download',
      path: '/android',
      sessionId: 'abcdefgh123',
      country: 'PL',
      meta: { file: FILE },
    });
  });

  it('resumes with a range without counting again', async () => {
    const res = await GET(req(FILE, { range: 'bytes=4-' }), ctx(FILE));
    expect(res.status).toBe(206);
    expect(res.headers.get('content-range')).toBe(`bytes 4-9/${BODY.length}`);
    expect(await res.text()).toBe('456789');
    expect(mocks.db.insertEvent).not.toHaveBeenCalled();
  });

  it('answers 416 to a range past the end', async () => {
    const res = await GET(req(FILE, { range: 'bytes=50-' }), ctx(FILE));
    expect(res.status).toBe(416);
    expect(res.headers.get('content-range')).toBe(`bytes */${BODY.length}`);
  });

  it('HEAD has the headers, no body and no count', async () => {
    const res = await HEAD(req(FILE, {}, 'HEAD'), ctx(FILE));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-length')).toBe(String(BODY.length));
    expect(res.body).toBeNull();
    expect(mocks.db.insertEvent).not.toHaveBeenCalled();
  });

  it('never serves another name or a path', async () => {
    for (const name of ['secret.txt', '../secret.txt', '..%2Fsecret.txt', 'regatta-1.7.6-98.apk', 'latest.json.tmp']) {
      expect((await GET(req(name), ctx(name))).status).toBe(404);
    }
    expect(mocks.db.insertEvent).not.toHaveBeenCalled();
  });
});
