// Release signing of the Android APK (sideloaded builds, owner 2026-12-04).
//
// The key never lives in the repository. The build machine's ~/.gradle/gradle.properties
// names it with four properties: REGATTA_ANDROID_STORE_FILE (absolute path of the keystore),
// REGATTA_ANDROID_STORE_PASSWORD, REGATTA_ANDROID_KEY_ALIAS, REGATTA_ANDROID_KEY_PASSWORD.
// Without them a release build falls back to Expo's debug key and Gradle prints a warning:
// such an APK must not be handed out, because a phone accepts an update only when it is
// signed with the same key as the installed app. Build steps: docs/design/mobile/ANDROID.md.
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// Regatta release key (plugins/with-android-release-signing.js)';
const PROPERTY = 'REGATTA_ANDROID_STORE_FILE';

function patchAppBuildGradle(gradle) {
  if (gradle.includes(MARKER)) return gradle;
  const configs = /^(\s*)signingConfigs\s*\{\s*$/m;
  const release = /^(\s*)release\s*\{\s*\n((?:\s*\/\/.*\n)*)(\s*)signingConfig signingConfigs\.debug\s*$/m;
  if (!configs.test(gradle) || !release.test(gradle)) {
    throw new Error('with-android-release-signing: signingConfigs or the release signingConfig not found in android/app/build.gradle');
  }
  return gradle
    .replace(configs, (line, indent) => [
      line,
      `${indent}    ${MARKER}`,
      `${indent}    release {`,
      `${indent}        if (project.hasProperty('${PROPERTY}')) {`,
      `${indent}            storeFile file(project.property('${PROPERTY}'))`,
      `${indent}            storePassword project.property('REGATTA_ANDROID_STORE_PASSWORD')`,
      `${indent}            keyAlias project.property('REGATTA_ANDROID_KEY_ALIAS')`,
      `${indent}            keyPassword project.property('REGATTA_ANDROID_KEY_PASSWORD')`,
      `${indent}        }`,
      `${indent}    }`,
    ].join('\n'))
    .replace(release, (block, indent, comments, inner) => [
      `${indent}release {`,
      `${inner}if (project.hasProperty('${PROPERTY}')) {`,
      `${inner}    signingConfig signingConfigs.release`,
      `${inner}} else {`,
      `${inner}    logger.warn('Regatta: ${PROPERTY} is not set, the release build is signed with the DEBUG key. Do not hand this APK out.')`,
      `${inner}    signingConfig signingConfigs.debug`,
      `${inner}}`,
    ].join('\n'));
}

module.exports = function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = patchAppBuildGradle(cfg.modResults.contents);
    return cfg;
  });
};
module.exports.patchAppBuildGradle = patchAppBuildGradle;
