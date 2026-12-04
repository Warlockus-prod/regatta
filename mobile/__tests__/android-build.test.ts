/**
 * Android APK (sideloaded, owner 2026-12-04; docs/design/mobile/ANDROID.md). Kotlin is not
 * compiled in jest, so these guard the sources and the generated Gradle text: what breaks
 * the build or the installed app silently if it drifts.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Image } from 'react-native';
import { bundledHtmlSource, bundledHtmlUri } from '../src/webview/bundled-html';

const MOBILE_ROOT = join(__dirname, '..');
const read = (path: string) => readFileSync(join(MOBILE_ROOT, path), 'utf8');
const KOTLIN = 'modules/vox-ads/android/src/main/java/expo/modules/voxads';

describe('packaged HTML pages on Android', () => {
  it('opens the res/raw copy of a release build and leaves every other address alone', () => {
    expect(bundledHtmlUri('assets_sailingoffline', 'android')).toBe('file:///android_res/raw/assets_sailingoffline.html');
    expect(bundledHtmlUri('file:///app/assets/sailing-offline.html', 'android')).toBe('file:///app/assets/sailing-offline.html');
    expect(bundledHtmlUri('http://10.0.2.2:8081/assets/assets/sailing-offline.html', 'android')).toBe('http://10.0.2.2:8081/assets/assets/sailing-offline.html');
    expect(bundledHtmlUri('file:///var/app/sailing-offline.html', 'ios')).toBe('file:///var/app/sailing-offline.html');
    expect(bundledHtmlUri(undefined, 'android')).toBeUndefined();
  });

  it('changes only an Android release resource and returns every other source as given', () => {
    const resolve = jest.spyOn(Image, 'resolveAssetSource').mockReturnValue({ uri: 'assets_radiooffline', width: 0, height: 0, scale: 1 });
    expect(bundledHtmlSource(42, 'android')).toEqual({ uri: 'file:///android_res/raw/assets_radiooffline.html' });
    expect(bundledHtmlSource(42, 'ios')).toBe(42);
    const file = { uri: 'file:///app/radio-offline.html' };
    expect(bundledHtmlSource(file, 'android')).toBe(file);
    resolve.mockRestore();
  });

  it('is used by every WebView that opens a packaged page directly', () => {
    expect(read('src/simulator/SimWebView.tsx')).toContain('bundledHtmlSource(Image.resolveAssetSource(offlineSource))');
    expect(read('src/course/OfflineRadioCourse.tsx')).toContain('source={OFFLINE_WEB_SOURCE}');
  });
});

describe('Android build configuration', () => {
  const appJson = JSON.parse(read('app.json'));
  const buildProperties = appJson.expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-build-properties');

  it('targets Android 8.0+, the minimum of VOX SDK for Android, on phone ABIs', () => {
    expect(buildProperties?.[1].android.minSdkVersion).toBe(26);
    expect(buildProperties?.[1].android.buildArchs).toEqual(['arm64-v8a', 'armeabi-v7a']);
  });

  it('keeps the app package equal to the iOS bundle id that names the app in ad requests', () => {
    expect(appJson.expo.android.package).toBe(appJson.expo.ios.bundleIdentifier);
    expect(appJson.expo.android.versionCode).toBe(Number(appJson.expo.ios.buildNumber));
  });

  it('asks for no storage or overlay permission', () => {
    expect(appJson.expo.android.blockedPermissions).toEqual(expect.arrayContaining([
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ]));
  });

  it('signs a release with the key named on the build machine, never a key from the repository', () => {
    expect(appJson.expo.plugins).toContain('./plugins/with-android-release-signing');
    const { patchAppBuildGradle } = require('../plugins/with-android-release-signing');
    const gradle = [
      'android {',
      '    signingConfigs {',
      '        debug {',
      "            storeFile file('debug.keystore')",
      '        }',
      '    }',
      '    buildTypes {',
      '        debug {',
      '            signingConfig signingConfigs.debug',
      '        }',
      '        release {',
      '            // Caution! In production, you need to generate your own keystore file.',
      '            // see https://reactnative.dev/docs/signed-apk-android.',
      '            signingConfig signingConfigs.debug',
      '            minifyEnabled false',
      '        }',
      '    }',
      '}',
      '',
    ].join('\n');
    const signed = patchAppBuildGradle(gradle);
    expect(signed).toContain("storeFile file(project.property('REGATTA_ANDROID_STORE_FILE'))");
    expect(signed).toMatch(/release \{\n\s+if \(project\.hasProperty\('REGATTA_ANDROID_STORE_FILE'\)\) \{\n\s+signingConfig signingConfigs\.release/);
    expect(signed).toContain('signed with the DEBUG key');
    // The debug build keeps the debug key.
    expect(signed).toMatch(/debug \{\n\s+signingConfig signingConfigs\.debug\n/);
    expect(patchAppBuildGradle(signed)).toBe(signed);
    expect(() => patchAppBuildGradle('android {}\n')).toThrow('not found');
    expect(signed).not.toMatch(/storePassword '/);
  });
});

describe('VOX SDK for Android bridge', () => {
  const gradle = read('modules/vox-ads/android/build.gradle');
  const bridge = read(`${KOTLIN}/VoxBridge.kt`);
  const view = read(`${KOTLIN}/VoxAdView.kt`);
  const module = read(`${KOTLIN}/VoxAdsModule.kt`);

  it('is an Android module of vox-ads, and vox-prebid stays iOS only', () => {
    const config = JSON.parse(read('modules/vox-ads/expo-module.config.json'));
    expect(config.platforms).toEqual(['apple', 'android']);
    expect(config.android.modules).toEqual(['expo.modules.voxads.VoxAdsModule']);
    expect(JSON.parse(read('modules/vox-prebid/expo-module.config.json')).platforms).toEqual(['apple']);
  });

  it('reports the SDK version it links', () => {
    const linked = gradle.match(/'io\.voxexchange:sdk:([0-9.]+)'/)?.[1];
    expect(linked).toBeTruthy();
    expect(bridge).toContain(`VOX_SDK_ANDROID_VERSION = "${linked}"`);
  });

  it('names the app, asks for non-personalised ads and reports "no ad" as no-fill', () => {
    expect(bridge).toContain('VoxSdk.appIdentity = VoxAppIdentity.Custom(pageUrl)');
    expect(bridge).toContain('VoxConsent.set(gdprApplies = 1)');
    expect(bridge).not.toMatch(/tcfConsentString\s*=/);
    expect(bridge).toMatch(/is VoxNoFillException\) "no-fill"/);
    expect(view).toMatch(/if \(placeId\.isEmpty\(\) \|\| pageUrl\.isEmpty\(\) \|\| language\.isEmpty\(\)\) return/);
    expect((view + module).match(/VoxBridge\.nameTheApp\(pageUrl\)/g)).toHaveLength(2);
  });

  it('exposes the same view, props and events as the iOS bridge', () => {
    const ios = read('modules/vox-ads/ios/VoxAdsModule.swift');
    for (const prop of ['placeId', 'kind', 'pageUrl', 'language', 'closeButtonDelay', 'reloadKey']) {
      expect(ios).toContain(`Prop("${prop}")`);
      expect(module).toContain(`Prop("${prop}")`);
    }
    expect(module).toContain('Events("onAdLoaded", "onAdFailed", "onAdCompleted")');
    expect(module).toMatch(/AsyncFunction\("showFullScreen"\) \{ placeId: String, closeButtonDelay: Double, pageUrl: String, _: String, promise: Promise ->/);
  });

  it('stops the ad when the slot leaves the screen', () => {
    expect(view).toMatch(/override fun onDetachedFromWindow\(\) \{[\s\S]*?teardown\(\)/);
    expect(module).toContain('OnViewDestroys { view: VoxAdView -> view.teardown() }');
  });
});
