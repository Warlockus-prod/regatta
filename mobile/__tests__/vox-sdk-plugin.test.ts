const { patchPodfile } = require("../plugins/with-vox-sdk");

const PODFILE = "target 'WeektoRegatta' do\n  use_expo_modules!\n  config = use_native_modules!\nend\n";

it("leaves the ad pods out without the Ads section and links VOX SDK 1 only with it", () => {
  const store = patchPodfile(PODFILE, false);
  expect(store).toContain("use_expo_modules!(exclude: ['vox-ads', 'vox-prebid'])");
  expect(store).not.toContain("VOXSDK");
  expect(patchPodfile(store, false)).toBe(store);

  // App Store build with the Ads section (1.7.1 on): VOX SDK 1, never PrebidMobile.
  const ads = patchPodfile(PODFILE, true);
  expect(ads).toMatch(/^ {2}use_expo_modules!\(exclude: \['vox-prebid'\]\)\n {2}# VOX SDK 1/m);
  expect(ads).toContain("pod 'VOXSDK', :git => 'https://github.com/Warlockus-prod/vox-sdk-ios.git'");
  expect(ads).not.toContain("'vox-ads'");
  expect(patchPodfile(ads, true)).toBe(ads);

  // Local test of VOX SDK 2 (VOX_PREBID=1): both ad modules linked.
  const prebid = patchPodfile(PODFILE, true, true);
  expect(prebid).toMatch(/^ {2}use_expo_modules!\n {2}# VOX SDK 1/m);
  expect(prebid).not.toContain("exclude");

  expect(() => patchPodfile("target 'X' do\nend\n", false)).toThrow("use_expo_modules! not found");
});

const BUILD_GRADLE = "buildscript {\n  repositories {\n    google()\n  }\n}\n\nallprojects {\n  repositories {\n    google()\n    mavenCentral()\n  }\n}\n";
const SETTINGS_GRADLE = "plugins {\n  id(\"expo-autolinking-settings\")\n}\nexpoAutolinking.useExpoModules()\n\ninclude ':app'\n";

it("adds the vendored VOX SDK for Android to the app's repositories only with the Ads section", () => {
  const { patchAndroidBuildGradle } = require("../plugins/with-vox-sdk");
  expect(patchAndroidBuildGradle(BUILD_GRADLE, false)).toBe(BUILD_GRADLE);
  const ads = patchAndroidBuildGradle(BUILD_GRADLE, true);
  expect(ads).toContain("allprojects {\n  repositories {\n    // VOX SDK for Android (plugins/with-vox-sdk.js)\n    maven { url \"$rootDir/../modules/vox-ads/android/maven\" }\n    google()");
  // Only the app's repositories, not the build script's.
  expect(ads.indexOf("vox-ads/android/maven")).toBeGreaterThan(ads.indexOf("allprojects"));
  expect(patchAndroidBuildGradle(ads, true)).toBe(ads);
  expect(() => patchAndroidBuildGradle("buildscript {}\n", true)).toThrow("allprojects { repositories { not found");
});

it("leaves the ad modules out of Android autolinking without the Ads section", () => {
  const { patchAndroidSettings } = require("../plugins/with-vox-sdk");
  expect(patchAndroidSettings(SETTINGS_GRADLE, true)).toBe(SETTINGS_GRADLE);
  const store = patchAndroidSettings(SETTINGS_GRADLE, false);
  expect(store).toContain("expoAutolinking.exclude = ['vox-ads', 'vox-prebid']\nexpoAutolinking.useExpoModules()");
  expect(patchAndroidSettings(store, false)).toBe(store);
  expect(() => patchAndroidSettings("include ':app'\n", false)).toThrow("useExpoModules() not found");
});
