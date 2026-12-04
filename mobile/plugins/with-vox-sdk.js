// Adds VOX SDK 1 (Hybrid Adtech) to the generated native projects: the iOS pod to the
// Podfile, and on Android the local Maven repository with the Android SDK (see below).
//
// VOXSDK is not published on CocoaPods trunk, so the local `VoxAds` pod
// (modules/vox-ads) cannot resolve it by name alone. We pin the git source to
// a commit so `expo prebuild` always produces the same build. The repository
// is private: `pod install` uses this Mac's git credentials (gh keychain).
// VOX_SDK_IOS_PATH=/path/to/vox-sdk-ios points the pod at a local checkout
// instead, for testing SDK changes before they are pushed. Never ship that.
const { withPodfile, withProjectBuildGradle, withSettingsGradle } = require('expo/config-plugins');

const VOX_SDK_GIT = 'https://github.com/Warlockus-prod/vox-sdk-ios.git';
// Tag 1.4.5 (15dc1c2): adId for VAST answers, native drops the logo the SSP repeats as the main image; 1.4.4 (e89e93d): VOXAds.lastAdInfo(forPlaceId:) gives the last request and answer per place, shown under each Ads slot; 1.4.3 (5e5b94c): MRAID expand fills the screen over Hybrid's fixed iframes and can always be closed (presented over full screen, keeps its banner); 1.4.2 (8b14cca): 728x90 fits a phone, small close cross on short banners, video shape matches the slot; 1.4.1 (d05c06b): per-ad banner analytics, VAST errors, one-tap clicks, app fields in mobileSdk; on top of 1.4.0 (end card, reward on onComplete, MRAID 3.0, native ads) (2026-11-18).
const VOX_SDK_COMMIT = '15dc1c204424a5fc1af5f7bed3be58de9ed95f6d';
const MARKER = '# VOX SDK 1 (plugins/with-vox-sdk.js)';

// The ad pods are linked only for a build with the Ads section
// (EXPO_PUBLIC_ADS_DEMO=1, src/config/ads-demo.ts; App Store builds from 1.7.1
// on). Without it the local ad modules are excluded from autolinking, so the
// binary carries neither VOXSDK nor PrebidMobile. VOX SDK 2 (vox-prebid,
// PrebidMobile) needs the Prebid Server on this Mac, so it is linked only with
// VOX_PREBID=1 for local tests and never ships.
const AD_MODULES = ['vox-ads', 'vox-prebid'];
const PREBID_MODULES = ['vox-prebid'];
const EXCLUDE_MARKER = '# Ads demo off (plugins/with-vox-sdk.js)';

function patchPodfile(podfile, adsDemo, prebid = false) {
  if (podfile.includes(MARKER) || podfile.includes(EXCLUDE_MARKER)) return podfile;
  const anchor = /^(\s*)use_expo_modules!.*$/m;
  if (!anchor.test(podfile)) {
    throw new Error('with-vox-sdk: use_expo_modules! not found in Podfile');
  }
  if (!adsDemo) {
    const list = AD_MODULES.map((name) => `'${name}'`).join(', ');
    return podfile.replace(
      anchor,
      (line, indent) => `${indent}${EXCLUDE_MARKER}\n${indent}use_expo_modules!(exclude: [${list}])`,
    );
  }
  const local = process.env.VOX_SDK_IOS_PATH;
  const source = local ? `:path => '${local}'` : `:git => '${VOX_SDK_GIT}', :commit => '${VOX_SDK_COMMIT}'`;
  const exclude = PREBID_MODULES.map((name) => `'${name}'`).join(', ');
  return podfile.replace(
    anchor,
    (line, indent) => `${prebid ? line : `${indent}use_expo_modules!(exclude: [${exclude}])`}\n${indent}${MARKER}\n${indent}pod 'VOXSDK', ${source}`,
  );
}

// Android: VOX SDK for Android (our fork github.com/Warlockus-prod/vox-sdk-android, tag 1.1.1)
// is not on Maven Central. Its built AAR and POM sit in modules/vox-ads/android/maven, a local
// Maven repository, which the app project must list so Gradle resolves the module's
// dependency. Without the Ads section the module is left out of autolinking instead, as on iOS.
const ANDROID_REPO_MARKER = '// VOX SDK for Android (plugins/with-vox-sdk.js)';
const ANDROID_EXCLUDE_MARKER = '// Ads demo off (plugins/with-vox-sdk.js)';

function patchAndroidBuildGradle(buildGradle, adsDemo) {
  if (!adsDemo || buildGradle.includes(ANDROID_REPO_MARKER)) return buildGradle;
  const anchor = /^(\s*)allprojects\s*\{\s*\n(\s*)repositories\s*\{\s*$/m;
  if (!anchor.test(buildGradle)) {
    throw new Error('with-vox-sdk: allprojects { repositories { not found in android/build.gradle');
  }
  return buildGradle.replace(
    anchor,
    (block, outer, inner) => `${block}\n${inner}  ${ANDROID_REPO_MARKER}\n${inner}  maven { url "$rootDir/../modules/vox-ads/android/maven" }`,
  );
}

function patchAndroidSettings(settings, adsDemo) {
  if (adsDemo || settings.includes(ANDROID_EXCLUDE_MARKER)) return settings;
  const anchor = /^(\s*)expoAutolinking\.useExpoModules\(\)\s*$/m;
  if (!anchor.test(settings)) {
    throw new Error('with-vox-sdk: expoAutolinking.useExpoModules() not found in android/settings.gradle');
  }
  const list = AD_MODULES.map((name) => `'${name}'`).join(', ');
  return settings.replace(
    anchor,
    (line, indent) => `${indent}${ANDROID_EXCLUDE_MARKER}\n${indent}expoAutolinking.exclude = [${list}]\n${line}`,
  );
}

module.exports = function withVoxSdk(config) {
  const adsDemo = process.env.EXPO_PUBLIC_ADS_DEMO === '1';
  config = withPodfile(config, (cfg) => {
    cfg.modResults.contents = patchPodfile(cfg.modResults.contents, adsDemo, process.env.VOX_PREBID === '1');
    return cfg;
  });
  config = withProjectBuildGradle(config, (cfg) => {
    cfg.modResults.contents = patchAndroidBuildGradle(cfg.modResults.contents, adsDemo);
    return cfg;
  });
  return withSettingsGradle(config, (cfg) => {
    cfg.modResults.contents = patchAndroidSettings(cfg.modResults.contents, adsDemo);
    return cfg;
  });
};
module.exports.patchPodfile = patchPodfile;
module.exports.patchAndroidBuildGradle = patchAndroidBuildGradle;
module.exports.patchAndroidSettings = patchAndroidSettings;
