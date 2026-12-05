import { renderHook } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { appDistribution } from '../src/analytics/distribution';
import { boardDevice, boardUserAgent } from '../src/ads/board-device';
import { createBoardFeed } from '../src/ads/board-feed';
import { adErrorLabel, adResultFor, adResultProps, useAdResultReport } from '../src/ads/measure';
import { placement } from '../src/ads/vox-placements';
import type { AdRequestState } from '../src/ads/AdSlot';

const mockCapture = jest.fn();
jest.mock('../src/analytics/use-analytics', () => ({ useAnalytics: () => ({ capture: mockCapture }) }));

const BANNER = placement('banner320x50');

beforeEach(() => mockCapture.mockClear());

describe('ad_result properties', () => {
  it('reports only answered requests', () => {
    expect(adResultFor({ status: 'idle' })).toBeNull();
    expect(adResultFor({ status: 'loading' })).toBeNull();
    expect(adResultFor({ status: 'loaded' })).toBe('filled');
    expect(adResultFor({ status: 'noFill' })).toBe('no_fill');
    expect(adResultFor({ status: 'error' })).toBe('error');
    expect(adResultFor(null)).toBe('no_bridge');
  });

  it('names the place, format, SDK, time and our own ad, and keeps the error short and without addresses', () => {
    expect(adResultProps(BANNER, 'vox1', { status: 'noFill', ms: 412 }, true)).toEqual({
      ad_place: 'banner320x50', ad_format: 'banner', ad_sdk: 'vox1', ad_result: 'no_fill', ad_ms: 412, ad_error: undefined, ad_house: true,
    });
    const error = adResultProps(BANNER, 'vox1', { status: 'error', ms: 9, detail: 'Unable to resolve https://ssp.hybrid.ai/auction/getad?request=%7B%22placeId%22' });
    expect(error?.ad_error).toBe('Unable to resolve url');
    expect(adErrorLabel('x'.repeat(200))).toHaveLength(60);
    expect(adErrorLabel('   ')).toBeUndefined();
  });
});

describe('useAdResultReport', () => {
  it('sends ad_result once per answer, again for a new request, never for a re-render', () => {
    const loading: AdRequestState = { status: 'loading' };
    const { rerender } = renderHook(({ state }: { state: AdRequestState }) => useAdResultReport(BANNER, 'vox1', state), { initialProps: { state: loading } });
    expect(mockCapture).not.toHaveBeenCalled();
    const filled: AdRequestState = { status: 'loaded', ms: 300 };
    rerender({ state: filled });
    rerender({ state: filled });
    expect(mockCapture).toHaveBeenCalledTimes(1);
    expect(mockCapture).toHaveBeenLastCalledWith('ad_result', expect.objectContaining({ ad_place: 'banner320x50', ad_result: 'filled', ad_ms: 300 }));
    rerender({ state: { status: 'loading' } });
    rerender({ state: { status: 'noFill', ms: 120 } });
    expect(mockCapture).toHaveBeenCalledTimes(2);
    expect(mockCapture).toHaveBeenLastCalledWith('ad_result', expect.objectContaining({ ad_result: 'no_fill' }));
  });

  it('reports a build without the ad module once as no_bridge', () => {
    const { rerender } = renderHook(({ state }: { state: AdRequestState }) => useAdResultReport(BANNER, 'vox1', state, { bridge: false }), { initialProps: { state: { status: 'idle' } as AdRequestState } });
    rerender({ state: { status: 'error', detail: 'unavailable' } });
    expect(mockCapture).toHaveBeenCalledTimes(1);
    expect(mockCapture).toHaveBeenLastCalledWith('ad_result', expect.objectContaining({ ad_result: 'no_bridge', ad_ms: undefined }));
  });
});

describe('Install source', () => {
  it('tells the App Store build from the Android APK, and a build can name its store', () => {
    expect(appDistribution('ios', undefined)).toBe('app-store');
    expect(appDistribution('android', undefined)).toBe('android-apk');
    expect(appDistribution('android', 'google-play')).toBe('google-play');
    expect(appDistribution('android', 'not a store!')).toBe('android-apk');
  });
});

describe('In-game board on Android', () => {
  const original = { os: Platform.OS, constants: (Platform as { constants?: unknown }).constants };
  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: original.os, configurable: true });
    Object.defineProperty(Platform, 'constants', { value: original.constants, configurable: true });
  });

  it('sends the device block and User-Agent of the VOX Android SDK', () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    Object.defineProperty(Platform, 'constants', { value: { Manufacturer: 'Google', Model: 'Pixel 8', Release: '14' }, configurable: true });
    expect(boardDevice()).toEqual(expect.objectContaining({ platform: 1, deviceManufacturer: 'google', deviceModel: 'android', deviceSubModel: 'pixel 8', os: 'android', osVersion: '14' }));
    expect(boardUserAgent()).toBe('Google Pixel 8; Android 14');
  });

  it('keeps the iOS shape on iOS', () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    expect(boardDevice()).toEqual(expect.objectContaining({ platform: 2, deviceManufacturer: 'apple', os: 'ios' }));
    expect(boardDevice()).not.toHaveProperty('deviceSubModel');
    expect(boardUserAgent()).toBe('iOS SDK');
  });

  it('reports every place it asked and sends the platform User-Agent', async () => {
    const results: [string, string][] = [];
    const headers: (Record<string, string> | undefined)[] = [];
    const fetchMock = jest.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      headers.push(init?.headers as Record<string, string> | undefined);
      return { status: 204, ok: true, text: async () => '' } as unknown as Response;
    });
    const feed = createBoardFeed(['p1', 'p2'], {
      fetch: fetchMock as unknown as typeof fetch,
      readImage: async () => null,
      openUrl: () => undefined,
      browser: () => ({ url: 'https://weektoregatta.com/', referrer: '', language: 'en', timezoneOffset: 0, screenWidth: 1, screenHeight: 1 }),
      device: () => ({ platform: 1, deviceType: 1, deviceManufacturer: 'google', deviceModel: 'android', os: 'android', osVersion: '14', screenWidthPixels: 1, screenHeightPixels: 1 }),
      userAgent: () => 'Google Pixel 8; Android 14',
      onResult: (placeId, status) => results.push([placeId, status]),
    });
    feed.handle(JSON.stringify({ type: 'ads.board', action: 'ready' }), () => undefined);
    await new Promise((resolve) => setImmediate(resolve));
    expect(results).toEqual([['p1', 'no-fill'], ['p2', 'no-fill']]);
    expect(headers[0]).toEqual({ 'User-Agent': 'Google Pixel 8; Android 14' });
  });
});
