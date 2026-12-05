# Android APK

Решение владельца 2026-12-04: собрать Android-версию приложения как устанавливаемый APK
(раздача файлом, не Google Play), чтобы люди на Android могли играть, и показывать в ней
рекламу раздела Ads. Код тот же, что у iOS 1.7.6 (97) (`claude/app-next` от `0b07246`), плюс
изменения ниже. Публикация в Google Play отдельный шаг и отдельное «да» владельца.

## Что отличается от iOS

- Офлайн-страницы (тренажеры, гонка, 3D-гавань, курс SRC) в релизной Android-сборке лежат в
  `res/raw`, и `require("...html")` дает голое имя ресурса вроде `assets_sailingoffline`.
  WebView его не открывает, поэтому `mobile/src/webview/bundled-html.ts` превращает его в
  `file:///android_res/raw/<имя>.html`. Курс sternik и другие страницы, которые читаются как
  текст (`mobile/src/course/local-course-asset.ts`), на Android сначала копируются из ресурсов
  в кэш приложения через `expo-asset` (на устройстве, без сети).
- Реклама: `mobile/modules/vox-ads/android/` это мост к VOX SDK для Android (наш форк
  `Warlockus-prod/vox-sdk-android`, тег `1.1.1`), двойник iOS-моста. Баннеры
  (`VoxWebAdView`), VAST-видео (`VoxVideoAdView`), полноэкранная (`VoxAdDialog`). Те же правила:
  запрос называет приложение адресом `https://weektoregatta.com/` (`VoxAppIdentity.Custom`),
  `gdpr: 1` без строки согласия, то есть только неперсонализированная реклама, «нет рекламы»
  уходит в JS как `no-fill`, и тогда место занимает наша реклама.
- Чего у Android SDK нет, и как это закрыто:
  - нативной рекламы и `lastAdInfo` нет: карточка нативной рекламы показывает нашу рекламу,
    в технической панели нет строк ответа SSP;
  - событий «загрузилось» и «видео досмотрено» нет: мост следит за видами самого SDK (WebView
    или плеер становятся видимыми, контейнер получил размер креатива; плеер дошел до конца);
  - язык запроса SDK берет из языка устройства, а не из языка, выбранного в приложении
    (на iOS язык приложения). Исправить можно только в SDK.
- Пакет `com.icoffio.regatta`, как bundle id iOS: тот же `applicationId` в `mobileSdk`, та же
  кампания Hybrid. `versionCode` равен номеру сборки iOS (тест версий).
- Минимум Android 8.0 (API 26, минимум VOX SDK), архитектуры `arm64-v8a` и `armeabi-v7a`
  (`expo-build-properties` в `mobile/app.json`). Разрешения: интернет, микрофон (радиокурс),
  вибрация; доступ к хранилищу и наложение поверх окон убраны (`android.blockedPermissions`).

## Где собирается

Только на Mac владельца. Облачная среда Claude не достает до `dl.google.com`, откуда ставятся
Android SDK и NDK. На Mac с 2026-11-18 стоят JDK 17 и Android SDK (их поставили для
vox-sdk-android), в профиле оболочки их нет, поэтому каждая команда начинается с:

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
```

Expo SDK 54 / React Native 0.81 просят platform `android-36`, build-tools `36.0.0`,
NDK `27.1.12297006` и CMake (ставит `sdkmanager`).

## VOX SDK для Android в репозитории

SDK не опубликован в Maven Central, поэтому собранный AAR и его POM лежат в
`mobile/modules/vox-ads/android/maven/` как локальный Maven-репозиторий;
`mobile/plugins/with-vox-sdk.js` добавляет его в репозитории приложения, если сборка с
разделом Ads (`EXPO_PUBLIC_ADS_DEMO=1`). Без раздела модуль `vox-ads` исключен из автолинковки,
как на iOS. Обновить SDK:

```sh
cd vox-sdk-android && git checkout <тег>
./gradlew :sdk:publishReleasePublicationToMavenRepository   # -> sdk/build/staging-deploy/
# скопировать io/voxexchange/sdk/<версия>/ (aar, pom, module) в mobile/modules/vox-ads/android/maven/
# поднять версию в mobile/modules/vox-ads/android/build.gradle и VOX_SDK_ANDROID_VERSION в VoxBridge.kt
```

## Подпись

Ключ не в репозитории. Его путь и пароли лежат в `~/.gradle/gradle.properties` Mac:
`REGATTA_ANDROID_STORE_FILE`, `REGATTA_ANDROID_STORE_PASSWORD`, `REGATTA_ANDROID_KEY_ALIAS`,
`REGATTA_ANDROID_KEY_PASSWORD` (`mobile/plugins/with-android-release-signing.js`). Без них
релиз подписывается отладочным ключом Expo и Gradle пишет предупреждение: такой APK раздавать
нельзя. Телефон принимает обновление только с тем же ключом, что у установленной версии,
поэтому ключ хранится с резервной копией: потеря ключа значит, что все, кто поставил APK,
должны удалить приложение (вместе с прогрессом) и поставить заново. Если позже будет
Google Play, этот же ключ можно отдать в Play App Signing, и установленные APK обновятся из
магазина.

## Сборка

```sh
cd mobile
npm ci && (cd .. && npm ci)
rm -rf android "$(node -e 'console.log(require("os").tmpdir())')/metro-cache"
EXPO_PUBLIC_ADS_DEMO=1 npx expo prebuild -p android --no-install
cd android && EXPO_PUBLIC_ADS_DEMO=1 ./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

`EXPO_PUBLIC_ADS_DEMO=1` нужен и для prebuild (ссылка на SDK), и для сборки (Metro вшивает
пункт Настройки > Ads в JS); кэш Metro чистится, иначе он может вшить старое значение
(история сборки 1.7.3 (88) в `AGENTS.md`).

## Проверка

Эмулятор `vox_api34` (Android 14, arm64) на Mac:

```sh
$ANDROID_HOME/emulator/emulator -avd vox_api34 -no-audio -no-boot-anim &
adb wait-for-device
adb install -r android/app/build/outputs/apk/release/app-release.apk
adb shell am start -n com.icoffio.regatta/.MainActivity
adb logcat | grep -E "ReactNative|VOX|Regatta|chromium"
```

Минимум перед раздачей: запуск с чистой установки, главная, тренажер «Настроить паруса»
(3D), гонка, «Манёвры», курс SRC, курс sternik, Настройки > Ads (сцены, баннер, видео,
полноэкранная, 3D-гавань). Журнал сборок: `docs/design/mobile/BUILDS.md`.

## Публикация на сайте

Решение владельца 2026-12-05: APK скачивают со страницы `https://weektoregatta.com/android`
(кнопка, инструкция установки на 7 языках, SHA-256 файла и сертификата). Файл в образ сайта не
входит: он лежит на томе данных рядом с базой, `${REGATTA_DB_DIR}/android/` (на vps2 том
`regatta_regatta_data`, в контейнере `/data/android/`). Отдает его маршрут
`src/app/android/[file]/route.ts` с докачкой (Range); каждое скачивание с начала файла пишется
в `/stats` событием `android.download` (панель «Android APK downloads»). Пока на томе нет
`latest.json` с настоящим файлом, страница пишет «скоро», а приложение молчит.

`latest.json` на томе:

```json
{ "versionCode": 97, "versionName": "1.7.6", "file": "regatta-1.7.6-97.apk",
  "size": 123456789, "sha256": "<64 hex>", "certSha256": "<64 hex>" }
```

Публично (`/android/latest.json`) уходят `versionCode`, `versionName`, `url`, `size`, `sha256`:
это читает проверка обновления в приложении (`mobile/src/updates/android-update.ts`).

Новая версия APK деплоя сайта не требует, только загрузку на том (делает администратор, с
«да» владельца):

```sh
# на Mac: файл с именем regatta-<версия>-<сборка>.apk и его latest.json
cp android/app/build/outputs/apk/release/app-release.apk dist/android/regatta-1.7.6-97.apk
node ../scripts/android-release-manifest.mjs dist/android/regatta-1.7.6-97.apk
scp dist/android/regatta-1.7.6-97.apk dist/android/latest.json vps2:/tmp/regatta-android/

# на vps2: сначала файл, потом latest.json (атомарно), владелец 1001 как у базы
docker run --rm -v regatta_regatta_data:/data -v /tmp/regatta-android:/in:ro alpine sh -c \
  'mkdir -p /data/android && cp /in/*.apk /data/android/ && \
   cp /in/latest.json /data/android/latest.json.tmp && \
   mv /data/android/latest.json.tmp /data/android/latest.json && chown -R 1001:1001 /data/android'
curl -sI https://weektoregatta.com/android/regatta-1.7.6-97.apk | head -5
curl -s https://weektoregatta.com/android/latest.json
```

Старые APK на томе можно оставлять: прежние ссылки продолжают работать. Порядок важен: если
`latest.json` укажет на файл, которого еще нет или у которого другой размер, страница и
приложение считают, что выпуска нет. nginx ничего не меняет: `/android/...` идет в приложение,
как и остальной сайт.

Ключ подписи у всех версий один и тот же: APK с другим ключом Android поверх не поставит, и
человеку придется удалить приложение вместе с прогрессом.
