# Week to Regatta - Mobile: Architecture & Change Map

Authoritative "how the mobile app is built and where every screen/element lives"
reference. Current mobile learning slice: 2026-10-15, `codex/learning-modules`.
Actual distribution state belongs to `BUILDS.md`.

## Ads: showcase and formats demo on VOX SDK 1 and VOX SDK 2

Settings -> Ads opens the showcase (owner 2026-12-01): eight scenes of the
app, each with one format where it would live, for screenshots and demos.
No place ids, SDK names or server answers on these screens: a slot shows only
the «Ad» mark, a long press on it opens the technical sheet (SDK switch,
request panel, technical mode, format catalogue), and when the server returns
no ad the place shows one of our own ads of the same size. The technical list
of formats with an SDK switch (owner requests 2026-10-30) is now the format
catalogue `/ads/formats`. Test build only: ads exist nowhere else in the app, and
`mobile/__tests__/ads-entry.test.tsx` fails if any file outside `app/ads`,
`src/ads`, `modules/vox-*` or `plugins/with-vox-*` imports an ad bridge.

- VOX SDK 1: `GET https://ssp.hybrid.ai/auction/getad` with `placeId`.
- VOX SDK 2: Prebid Mobile 3.4.1 -> Prebid Server (test: `http://localhost:8200`,
  built from source in `~/App/sdk_hybrid/vox-sdk-2/server`) -> `vox` adapter ->
  `POST https://ssp.hybrid.ai/prebid/server/v1/auction` with `placementId`.

Details, SDK limits and release prerequisites: `ads-lab.md`.

- `mobile/app/ads/index.tsx` - the Ads tab. By default the showcase hub: photo header, scene cards in two groups, app screens and the game (`src/ads/showcase/scenes.ts`), and a Settings block at the end ("Technical view" switch, row to the format catalogue); sends no ad request. With "Technical view" on it renders the format catalogue instead, as the tab was before the showcase (owner 2026-12-01).
- `mobile/app/ads/weather.tsx` - scene "Weather on the water": live wind, waves and current from `/api/weather` for a spot chosen by the phone's time zone (no location permission; `?spot=` from the map), skipper's tip, 300x250 in the feed and 320x50 pinned at the bottom.
- `mobile/app/ads/marinas.tsx` - scene "Marinas on the map": Europe map with nine spots, the card of the chosen one with live wind, season and a 320x50 banner.
- `mobile/app/ads/anatomy.tsx` - scene "Parts of a yacht": side drawing with ten numbered parts (names and descriptions from `src/data/anatomy.ts`, points from `src/data/anatomy-visuals.generated.ts`) and a 16:9 video in the article.
- `mobile/app/ads/resorts.tsx` - scene "Where to sail": sailing areas by month on map tiles, a native ad as the second card.
- `mobile/app/ads/boats.tsx` - scene "Boat tour": stories of four boat types, the third page is a 300x600 ad.
- `mobile/app/ads/finish.tsx` - scene "Race finish": a three-race series; a rewarded video unlocks the tactician's tip, "Next race" may show the full-screen ad and goes on without one.
- `mobile/app/ads/mini-game.tsx` - scene "Mini game": tactics article with the MRAID game 300x600.
- `mobile/app/ads/app-open.tsx` - scene "App launch" (App Open): from a button only, a full-screen ad under the app's icon and name, the 320x480 place, "Continue to the app" and a 5 s countdown that waits while the technical sheet is open and stops in the technical view; a real launch never shows an ad.
- `mobile/app/ads/harbour.tsx` - scene "Harbour in 3D": the installed sailing package at `/ads?mode=harbour` (`src/features/ads-lab/harbour/`), ads on a bridge, rooftops, shop signs, a café, buses and a kiosk, each surface counting its own views; the billboard alone asks Hybrid for the 640x360 in-game place through `src/ads/useBoardFeed.ts`.
- `mobile/app/ads/sponsored.tsx` - scene "Sponsored race": the same harbour at `/ads?mode=sponsored` in a made-up sponsor's colours with its marks and a countdown; a direct deal, no ad request.
- `mobile/app/ads/reward-now.tsx` - scene "Reward before the start" (rewarded interstitial): the reward named first, the video after 5 s unless the player starts without the tip; the tip only after the SDK's completion event (`RewardedPlayer.tsx`), VOX SDK 2 through Prebid's rewarded.
- `mobile/app/ads/pause.tsx` - scene "Race paused": the race HUD over a still of the harbour (`mobile/assets/ads/harbour-bridge.jpg`); the 300x250 place exists only on the pause screen and unmounts on Resume.
- `mobile/app/ads/formats.tsx` - the format catalogue reached from the showcase; the view itself is `mobile/src/ads/FormatCatalog.tsx` (display, interstitial, rewarded, video, native, MRAID game, in-game, with the SDK switch and status, and the "Technical view" switch at the end); the technical screens below show ids and answers as before.
- `mobile/app/ads/display.tsx` - swipe pager of simulated screens: anchored 320x50, in-content 300x250, in-feed 320x480, half page 300x600, tablet 728x90; each page requests once when first shown.
- `mobile/app/ads/interstitial.tsx` - race-finish screen, "Next race" calls `VoxAds.showFullScreen`.
- `mobile/app/ads/rewarded.tsx` - opt-in offer, full-screen VAST 9:16 (`src/ads/RewardedPlayer.tsx`), the reward only after the SDK's completion event (VOX SDK 1.4.0); a 15 s countdown runs while it plays, closing earlier forfeits.
- `mobile/app/ads/video.tsx` - in-article VAST 16:9 and 9:16.
- `mobile/app/ads/mraid-game.tsx` - MRAID game: a 300x600 inline slot (placement `mraidGame`, the moderated 300x600 place) in an article; a tap expands the creative to full screen (VOX SDK 1.4.3 stretches Hybrid's fixed frames), the creative is a short regatta round a buoy with an end card. Creative source: `~/App/sdk_hybrid/vox-sdk-2/rich-media/mraid-regatta/`.
- `mobile/app/ads/in-game.tsx` - the installed sailing package at `/ads` (3D yacht, three local test boards); Back returns to the format list. The board feed comes from `src/ads/useBoardFeed.ts`, shared with the harbour.
- `mobile/src/ads/showcase/` - the showcase layer: `AdMark.tsx` («Ad» mark, long press), `TechSheet.tsx` (bottom sheet with the technical side of a scene), `tech-mode.ts` (the "Technical view" choice, kept in AsyncStorage `regatta.ads.view.v1`, default off), `ViewSwitch.tsx` (its switch row, on the hub, the catalogue and the sheet), `HouseAd.tsx` (our own ad for an empty place: strip, card, wide or tall by the place size; opens the course, the race or the spots), `NativeAdCard.tsx` (native ad drawn as a feed card), `EuropeMap.tsx` + `europe-map.generated.ts` (land outline from Natural Earth via `mobile/scripts/build-europe-map.py`, same projection in `project()`), `Compass.tsx`, `useSpotWeather.ts`, `text.ts` (shared copy and `pickTree`), `scenes.ts` and `content/*.ts` (seven-language copy and data of each scene; spots, resorts, boats, finish, pause, app open, reward before the start, geo helpers). Photos: `mobile/assets/ads/` (own gallery, Göcek and Fethiye; `harbour-*.jpg` are stills of the 3D harbour in English, rendered from the offline bundle).
- `mobile/src/ads/SdkSwitch.tsx` - VOX SDK 1 / 2 switch shared by the catalogue and the technical sheet; `useNativeAd.ts` - native ad load, release and click; `RewardedPlayer.tsx` - the full-screen VAST rewarded player shared by `rewarded.tsx` and the finish scene.
- `mobile/src/ads/AdSlot.tsx` - inline slot (technical variant: label, native view, real-size frame on no fill; showcase variant: «Ad» mark, our own ad on no fill, request panel only in technical mode, `onSheet` for screens that close by themselves) and `RequestPanel` (endpoint, placeId, status, ms, retry, and with VOX SDK 1.4.4 the SSP answer from `src/ads/ad-info.ts`: code, winning adId, network, size, bidId, seance, app id, page, SDK).
- `mobile/src/ads/sdk.ts` - SDK switch (in memory, opens on SDK 1), Prebid Server URL and account, configID `wtr-<placement key>`, lazy Prebid start.
- `mobile/modules/vox-prebid/` - local Expo module for VOX SDK 2: `VoxPrebidModule.swift` (start with an explicit status URL, interstitial, rewarded with the SDK reward event), `VoxPrebidBannerView.swift` (banner / outstream video, stops refresh off screen).
- `mobile/src/ads/full-screen.ts` - full-screen ad order: the 1080x1920 place, then the 320x480 place; both requests name the app.
- `mobile/src/ads/board-feed.ts` - in-game board feed for `mobile/app/ads/in-game.tsx` and `harbour.tsx` (through `useBoardFeed.ts`, which adds the app's address, language, screen and device block and stops with the screen): asks Hybrid on those screens only with the app's identity in `browser.url` and `sdkInfo.applicationId`, hands the image to the page as data, fires Hybrid's trackers only on the page's counted view.
- `mobile/src/ads/strings.ts` - seven-language copy; `formats.ts` - format order and routes; `vox-placements.ts` - place IDs, endpoint, `VOX_APP_BUNDLE_ID` and `VOX_APP_PAGE_URL`, the app's identity in every VOX SDK 1 request (`https://<bundle id>/`, recorded by Hybrid as Domain `com.icoffio.regatta` instead of its fallback website; a label for our own test campaigns only until Hybrid's server takes real app identity; VOX SDK 2 sends no identity; `docs/design/mobile/ads-lab.md`, last section); `FakeContent.tsx` - grey content blocks.
- `mobile/modules/vox-ads/` - local Expo module: `VoxAdsModule.swift` (interstitial, `browser(pageUrl:language:)`), `VoxAdView.swift` (banner / VAST view, sends nothing without `pageUrl` or `language`, HTTP 204 reported as `no-fill`; off screen it stops web creatives and detaches video players, because SDK 1.2.3 otherwise keeps them alive), `index.ts` (null when the native module is absent: Android, Expo Go, Jest).
- `mobile/plugins/with-vox-sdk.js` - adds `pod 'VOXSDK'` from the private GitHub repository pinned to a commit (`VOX_SDK_IOS_PATH` = local checkout for testing unpushed SDK fixes); `with-min-pod-deployment-target.js` - raises pod targets below iOS 15.1 (Xcode 27 rejects them).
- `mobile/src/navigation/visibility.ts` - all `/ads` routes hide the tab bar.
- `mobile/__tests__/ads-entry.test.tsx` - in-game route and recovery, showcase hub (every scene opens and has a screen file, no ids on the hub), format catalogue navigation, the "Technical view" switch and its saved choice, no-fill mapping, placement table; `ads-showcase.test.tsx` - seven languages and typography of all showcase copy, spot by time zone and no location permission, wind and coordinate formats, map projection, weather scene with our own ads, ids only behind the long press or in technical mode, marina pins, anatomy parts, the finish series without an SDK; `ads-showcase-game.test.tsx` - the harbour asks only for the billboard's place, the sponsored race asks nothing, the pause place only while paused, the App Open countdown and its hold, the announced reward, skipping it and a video left early; `ads-app-identity.test.tsx` - the identity equals the bundle id, and it and the app's language reach every format; `screens/settings.test.tsx` - Settings entry reaches `/ads`, its caption follows the view.

`mobile/scripts/offline-sailing/entry.tsx` still dispatches the web `/ads`
route to the local 3D lab; shared scene/camera code is mapped in the root
architecture.

## 0. READ FIRST - where the code lives

| App | Lives in | Release branch | Ships via | URL / target |
|---|---|---|---|---|
| Web | `src/` | `main` | GitHub Actions -> VPS Docker | weektoregatta.com |
| Mobile | `mobile/` | `main` | Local Xcode archive -> App Store Connect | App Store / TestFlight |

The branches were consolidated on 2026-06-21. The old `app` branch is historical
and is no longer the release source. Do not switch to it for mobile changes.
For the mobile-first 1.7.0 TestFlight iteration, build from the reviewed
`codex/learning-modules` commit. Website adaptation and deployment follow later.
See `BUILDS.md` for the release journal.

**Shared 3D module:** `/simulator2` renders the React Three Fiber scene from
`src/features/simulator-3d`. Native `mobile/app/simulator2.tsx` hosts the same
production route via `SimWebView`. A website deployment updates the scene for
installed apps; native loading/error handling requires an app binary update.
`scene-ready` means the yacht asset is mounted, not merely that HTML loaded.
`scene-error`, HTTP errors and content-process termination show native retry.
3D requires internet; the offline fallback remains available.

**Since 1.6.2 (build 43):** the app bundles Trainer and 3D in
`assets/sailing-offline.html`; both native routes load that asset through
`SimWebView`. A web deployment does not update this bundled version. Language
and drill parameters are injected; the shared source is checked by the offline
build script. The paragraph above describes builds before 1.6.2.

3. **The website's "Points of Sail" (clean sector wheel) is WEB code** (`src/`), a
   different component from the mobile one. Matching the mobile screen to the web
   means changing the MOBILE component, not the web one.

4. **TestFlight builds are local + manual** (see `ship-expo-ios-appstore` skill /
   `V1.1_RELEASE_CHECKLIST.md`): bump `mobile/app.json` version+buildNumber, prebuild,
   pod install, xcodebuild archive, export, `altool --upload-app`. EAS config exists
   but is dormant (no Expo login on the build machine). So a code change is NOT live
   in TestFlight until a new build is archived + uploaded. "I changed the code" != "the
   build changed".

---

## 1. Run / build / release

- **Dev loop:** `cd mobile && npx expo run:ios` (builds the dev client to the iOS
  Simulator and connects Metro). Fast Refresh applies most JS edits live.
- **Release (current, local Xcode):** bump `mobile/app.json` `version` + `ios.buildNumber`
  (+ `android.versionCode`), then prebuild -> pod install (`LANG=en_US.UTF-8`) ->
  xcodebuild archive (Automatic signing + ASC `.p8` key) -> exportArchive ->
  `altool --upload-app`. Then App Store Connect REST scripts in `mobile/scripts/asc-*.mjs`.
- **TestFlight pre-release train = `CFBundleShortVersionString` (= `expo.version`).** A
  version that reaches READY_FOR_SALE CLOSES its train; bump `expo.version` every release
  or `altool` bounces with a hidden `90186` train-closed error.
- **App Store review prompt:** `mobile/src/review/review-prompt.ts` (expo-store-review)
  asks for a rating after 3 wins, at most once per 120 days. A win is the first
  passed bootcamp quiz of a lesson (not "Open"), a saved sail theory check, a
  passed mock exam, or a race podium that is not last place (`isReviewPodium`).
  The call sites sit next to the matching analytics events.
- **Languages shown by iOS and the App Store** come from `CFBundleLocalizations` in
  `mobile/app.json`; without it the store page lists "English" only. Per-language
  permission texts (the microphone prompt, which names both the SRC radio
  simulator and the sternik oral exam practice) live in `mobile/locales/<lang>.json`
  (Expo `locales`). Both take effect with the next build.
- **Privacy manifest** lives at `expo.ios.privacyManifests` in `mobile/app.json`,
  the only place Expo's PrivacyInfo step reads it (until build 48 it sat in the
  expo-build-properties options, which ignore it, so the shipped
  `PrivacyInfo.xcprivacy` declared no collected data). Guarded by
  `mobile/__tests__/app-config.test.ts`.
- **Analytics consent** (`mobile/src/persistence/analytics-consent.ts`) is shared
  by every mounted hook. The WebView hosts (`SectionWebView`, `SimWebView`,
  `OfflineRadioCourse`) mount only after the choice is read, inject the
  no-analytics flag (`window.__REGATTA_NO_ANALYTICS__` plus sessionStorage
  `regatta.noanalytics.v1`) when it is off, and key the WebView on it. "Clear all
  data" keeps this row. PostHog runs with `disableGeoip: true`.
- **Trainer controls** (`mobile/src/persistence/controls.ts`, key
  `regatta.controls.v1`, the same record as the website's
  `src/features/trainer-controls/prefs.ts`): sliders or wheels and the click
  sound, set in Settings > Trainers. `SimWebView` injects the record as
  `window.__REGATTA_CONTROLS__` before the page runs (it does not wait for the
  read: a later value is injected live) and stores what the page posts back as
  `{"type":"controls-prefs"}`. No vibration on the controls (owner decision
  2026-10-19, kept by decision 4 of 2026-10-31). Tests:
  `mobile/__tests__/controls-prefs.test.ts`, `mobile/__tests__/sim-webview.test.tsx`.
- **Race haptics** (M3-4, owner decision 4 of 2026-10-31,
  `mobile/src/simulator/race-haptics.ts`): the race page posts
  `{"type":"race-haptic","event":"start"|"mark"|"contact"|"finish"}` for the
  start gun, a mark rounding, a contact and the finish (never for steering,
  wheels or sheets; web side `src/lib/race-haptics.ts`). `SimWebView` handles it
  right after the diagnostic batches and never passes it on: exactly those two
  keys and one of the four events, only from `/game` or `/multiplayer`, at most
  one per 300 ms, mapped to expo-haptics (start `impactAsync(Heavy)`, mark
  `impactAsync(Medium)`, contact `notificationAsync(Warning)`, finish
  `notificationAsync(Success)`). `SimWebView` announces the handler with
  `window.__REGATTA_RACE_HAPTICS__ = true` in its language script on the race
  screens only (false elsewhere); the page offers the switch and posts the
  message only when it sees that flag, so an older installed build that loads
  the live `/multiplayer` page (1.6.4 (48), 1.7.0 (74)) shows no switch that
  does nothing and never sends a "haptics" diagnostics row its older parser
  would reject. The "Vibration" switch lives in the race page
  (`regatta.race.haptics.v1`, default on). On `/game` (bundled offline page) it
  crosses the race storage bridge into AsyncStorage like race sound. The live
  `/multiplayer` page has no storage bridge, so its choice (like its race
  sound) stays in that WKWebView's own localStorage: solo and multiplayer keep
  separate values on purpose for now, because injecting stored rows into an
  online origin is a separate decision. Test:
  `mobile/__tests__/race-haptics.test.tsx`.
- **Radio work screen** (owner 2026-10-24): the SRC simulator, the controls
  lessons and the live conversation open a fixed work screen with the radio
  pinned and the task panel scrolling under it
  (`src/app/radio/symulator/RadioWorkspace.tsx`, the same code in the offline
  bundle and in `?embed=1`). While it is open the page posts
  `{"type":"radio-workspace","open":true}` and `OfflineRadioCourse` hides the
  stack header and the tab bar (`hideMainNavigation` in `mobile/src/navigation/visibility.ts`) (the page's own bar has the exit; the swipe back still leaves the
  course), giving the 44pt back to the task panel; `open:false`, a mode switch, a
  reload or a load error bring the header back.
- **Radio trainer language** (owner 2026-10-24): the trainer runs in all seven
  languages. `OfflineRadioCourse` injects `window.__REGATTA_APP_LANG__` (the
  app language) into the offline bundle and opens the online pages with
  `?lang=<app language>`; the bundle's i18n shim
  (`mobile/scripts/offline-radio/i18n.tsx`) knows all seven, and
  `SternikLangScope` keeps everything except `/radio/symulator` in PL / RU. The
  course bar offers the app language next to PL and RU; an explicit choice is
  stored in `regatta.radio.offline.lang.v2` (the old v1 key was written
  automatically and is no longer read).
- **No native trainer of its own.** `app/simulator/index.tsx` only redirects to
  the trainer pages (SimWebView, the bundled offline site when there is no
  network); the old native fallback trainer with its wheel deck, wheel clicks,
  marks missions and simulation loop was removed with audit finding 23
  (2026-11-28). The three marks missions (beam run through gates, windward
  and back, two tacks round two marks) came back 2026-12-01 as the sailed
  courses of Manoeuvres (`src/data/manoeuvres.ts`, rounding counted in
  `src/features/manoeuvres/course.ts`), which the app opens from the site and
  the offline bundle like every other exercise. The wheels live in the web
  trainers (`src/features/trainer-controls/`), whose settings copy the app's
  Settings > Trainers reads (`sound-copy.ts`, metro watches that folder). The
  app plays no sound files of its own and has no audio module: `expo-audio`,
  the four `wheel-*.wav` clicks and their generator script were removed
  2026-12-01, the next native build drops the module.
- **Offline Basics and Anatomy draw the site's pictures.** The Basics fallback
  (`app/simulator-basics`, `src/simulator-basics/BasicsRadar.tsx`) draws the
  site's "Learn to steer" radar with react-native-svg from the shared palette and
  geometry in `src/lib/basics-radar.ts` (deep water, the same as every top view).
  The offline Anatomy (`app/anatomy-offline`, `src/anatomy/YachtHotspots.tsx`)
  marks each part on the same two drawings its part card uses
  (`src/data/anatomy-visuals.ts`): deck parts on the plan, the rest on the
  profile; where 44 pt buttons overlap, a tap goes to the nearest dot.
- **Orientation**: `app.json` allows every orientation and the
  `expo-screen-orientation` plugin starts the app locked to portrait
  (`initialOrientation: PORTRAIT_UP`); `mobile/src/simulator/orientation.ts`
  unlocks only while a trainer WebView (`tier` set) is focused, and the tier
  switcher hides when the phone is turned. Native module: needs a new build.
- **iOS 27 needs the UIScene life cycle.** Apps linked against the iOS 27 SDK
  (Xcode 27) close at launch on iOS 27 without it, which is what happened to 1.6.2.
  `mobile/plugins/with-uiscene.js` adds it at prebuild: single-scene manifest in
  Info.plist, a generated `SceneDelegate.swift` that owns the window, starts React
  Native in it and routes `regatta://` links and user activities through the
  AppDelegate (so Expo linking sees cold-start links), an AppDelegate without a
  window, and a Podfile step that raises pod targets below iOS 15.1 (Xcode 27
  rejects them). The plugin throws if the Expo AppDelegate template changes.
  Remove it when moving to Expo SDK 57.0.23+ (`ios.enableSceneSupport`) or 58
  (default). Gate G2 now includes a clean-install launch on the newest iOS.
- **Current state:** the top row of `BUILDS.md` and the release sections of
  `CHANGELOG.md` (not repeated here, it goes stale).

---

## 2. Screen map (route -> file -> what it renders)

All routes under `mobile/app/` use expo-router v6 and a Stack wrapped by
`AppNavigation`, with five product destinations. The bar hides for instruments.

| Route | File | What it does | Render tech |
|---|---|---|---|
| `/` | `app/index.tsx` | Home menu: wordmark, daily banner, start cards, live wind, nav rows | plain RN |
| `/simulator` | `app/simulator/index.tsx` | Redirects to the trainer pages (`SimWebView`, the bundled offline site without network); no native trainer of its own since audit finding 23 | WebView |
| `/game` | `app/game/index.tsx` | Solo race vs AI: countdown, marks, finish, result | **Skia** + `SkiaYacht` |
| `/courses` | `app/courses/index.tsx` | **Points of Sail** explorer (see section 5) | `PointsOfSailDiagram` (**Skia** + SVG labels) |
| `/anatomy` | `app/anatomy/index.tsx` | Yacht anatomy: SVG hotspots + part detail | **SVG** |
| `/racing` | `app/racing/index.tsx` | Tactics: right-of-way rules + strategy diagrams | **SVG** (`RacingDiagrams`) |
| `/bootcamp` + `/bootcamp/[id]` | `app/bootcamp/index.tsx`, `[id].tsx` | 8 lessons in 3 modules; goal, understand / check / practice, saved place | `FoundationScene` / wind pilot (**SVG**), `QuizCard` |
| `/rules` + `/rules/[id]` | `app/rules/index.tsx`, `[id].tsx` | Rule scenarios + reveal | `RuleScenarioDiagram` (**SVG**) |
| `/quick` | `app/quick/index.tsx` | 6 quick-refresh tips | plain RN |
| `/glossary` | `app/glossary/index.tsx` | Searchable term glossary | plain RN |
| `/gallery` | `app/gallery/index.tsx` | Photo/video gallery by year | plain RN |
| `/spots` | `app/spots/index.tsx` | Venues + live wind/wave (Open-Meteo) | plain RN |
| `/checklist` | `app/checklist/index.tsx` | Pre-race checklist + progress | plain RN |
| `/onboard` | `app/onboard/index.tsx` | Shipboard culture/commands | plain RN |
| `/coach` | `app/coach/index.tsx` | Post-race AI coach (calls `/api/coach`) | plain RN |
| `/ask` | `app/ask/index.tsx` | Sailing AI chat (calls `/api/ai-chat`) | plain RN |
| `/settings` | `app/settings.tsx` | Language (7) + units + privacy + data | plain RN |
| `/leaderboard` | `app/leaderboard/index.tsx` | Local + global leaderboard | plain RN |
| `/history` | `app/history/index.tsx` | Race history + replay/coach actions | plain RN |
| `/replay/[id]` | `app/replay/[id].tsx` | World records use bundled3D; historical pixel records keep their scrubber; unavailable world data shows Back | **Bundled3D** / legacy **Skia** |
| `/multiplayer` + `host`/`join`/`race/[code]` | `app/multiplayer/*` | Live web room (`/multiplayer`, shared with the site) in `SimWebView`; `host`/`join`/`race/[code]` redirect to it | WebView |
| `/race-3d` | `app/race-3d/index.tsx` | The solo race seen from the boat: web `/game?view=3d` in `SimWebView` (online), with the Race hub venue and shore written into the page's localStorage (`localStorage` prop); offline falls back to the native `/game` | WebView |
| `/manoeuvres` | `app/manoeuvres/index.tsx` | Manoeuvres from the bundled sailing package (`sailing-offline.html`, route `/manoeuvres`): docking under engine on the harbour model and the sail exercises. Stars cross to AsyncStorage through `src/persistence/manoeuvres-web-storage.ts` (one row, `regatta.manoeuvres.v1`); the page opens only after that row is read. Bottom bar hidden on the route (`src/navigation/visibility.ts`); opened from the Practice hub (catalog `native: "/manoeuvres"`) | WebView (offline) |

Root layout / providers: `app/_layout.tsx` (ErrorBoundary -> GestureHandler ->
SafeArea -> I18nProvider -> AnalyticsProvider -> SplashGate -> FirstLaunchGate -> Stack).

---

## 3. Design system (`mobile/src/design-system/`)

- **Tokens** (`tokens.ts`): two palettes with the same keys. `lightColors` is the v3
  "paper" look (paper `#f7f5f0`, ink `#123247`, action blue `#006ea6`, teal
  confirmation `#006d70`, sand chips `#e9ddc7`) and is the app default `colors`.
  `darkColors` is the dark-ocean palette of builds up to 1.6.3. Key names are roles:
  `accentCyan` means "action colour" (blue on paper, cyan on dark). Also `spacing`,
  `radii` (`control` 14, `card` 20, `photo` 24, `sheet` 28), `shadow`/`darkShadow`,
  `glow`/`darkGlow`. The web keeps its own palette (the site is not on v3 yet).
- **Navigation:** five equal tabs from `navigation/tabs.ts`; the fifth is Menu (title,
  search, then the whole catalog; "My progress" is a collapsed row after the catalog). No Menu button in headers: where the tab bar is
  hidden (instrument screens) the explicit way out is a chevron-only Back.
- **Large text:** tab labels stay on one line (shrink to fit, growth capped at 1.3x),
  Back is chevron-only on every screen, the Home photo title grows at most 1.4x, and
  from a font scale of 1.6 the decorative thumbnails (Home card and paths, course path
  icon tiles) are not drawn so titles get the full width.
- **Surfaces** (`surface.tsx`): current source uses `AppSurface`/`appStackOptions`
  for day activity chrome, including simulator/race/replay, diagnostics, offline
  anatomy and embedded course hosts. This matches the fixed-light native shell;
  global native Dark/Auto is not yet available. Explicit scene/diagram/hardware
  colors stay independent. `DarkSurface` remains available for deliberate dark
  subtrees; shared Icon/Slider/WheelDeck read the surface palette.
- **Embedded theme** (`mobile/src/design-system/embedded-theme.ts`): before-load
  and after-load host injection sets a closed light/dark override and emits a
  theme event without writing web preferences or course/race data. Sailing,
  radio and Sternik HTML default to light. Analytics guards stay first.
- Theme contracts: `mobile/__tests__/app-surface.test.tsx` checks headers/status
  and surface-aware controls; `mobile/__tests__/embedded-theme.test.ts` executes
  the actual host script before/after the document root without storage access.
  Installed visual acceptance of this source remains separate from delivered69.
- **Status bar:** the app is scene-based (`plugins/with-uiscene.js`), and iOS ignores the
  UIApplication status bar API there, so `UIViewControllerBasedStatusBarAppearance` is on
  and each screen sets `statusBarStyle` through its stack options (root default `dark`;
  Home switches between `light` over the photo and `dark` over paper). Content never
  scrolls under the clock: screens with a header are cleared by it, the tab hubs
  (`navigation/ProductHub.tsx`: Menu, Learn, Practice, Race) keep `Screen`'s top inset
  as a fixed paper strip outside the scroll view, and Home fades in its own paper strip
  once the sheet reaches the top.
- **Shared components** (barrel `components/index.ts`): `Screen`, `Text` (7 variants, incl. `eyebrow`),
  `Card`, `Button`, `Icon` (SVG glyphs), `ListRow`, `EmptyState`, `Skeleton`,
  `PulsePill`, `Wordmark`, `Slider`, `OfflineBanner`, `ErrorBoundary`, `PlaceholderScreen`.
- **Rich/visual components** (each used by one screen family): `SkiaYacht` (Skia yacht
  primitive), `PointsOfSailDiagram` (courses), `LessonDiagram`, `RuleScenarioDiagram`,
  `RacingDiagrams`, `WindNowCard`, `QuizCard`, `PhotoAnnotation` (image with numbered
  details, list and closeup) and `DiagramStates` (one drawing, named states, key, limit),
  the last two for the lesson template in `src/lessons`.

Note: some screens define small composites inline (e.g. `FilterChip`, `HudStat`) rather
than in the design system - if you can't find a control in `design-system/`, grep the screen file.

---

## 4. Shared modules + content (`mobile/src/`)

| Dir | Purpose |
|---|---|
| `analytics/` | PostHog (provider, hook, events, config). No-ops when key absent. |
| `api/` | HTTP clients to the **shared web backend** (`weektoregatta.com/api/*`): `chat.ts`, `coach.ts`, `daily.ts`, `leaderboard.ts`, `weather.ts`. No separate mobile backend. |
| `simulator/` | The WebView shell around the web trainers and the race: `SimWebView.tsx`, `race-shell.ts` (no edge swipe, no dimming, safe areas, a killed web process comes back), `race-haptics.ts`, `orientation.ts` (landscape only in the trainers), `passthroughQuery.ts`; `sail-*` and `types.ts` for the `SkiaYacht` sprite; `physics/` (shim to the golden VPP engine). The native trainer loop, wheel deck, wheel sound and marks missions were removed with audit finding 23; the missions became the sailed courses of Manoeuvres. |
| `courses/` | `polar.ts` - polar/VPP curve builder. **Used by the Points-of-Sail diagram.** |
| `game/` | `course.ts` (courses, marks and finish line for the coach and the replay), `SharedRaceHost.tsx` (the one local race, shared with the website), `RaceHelmChoice.tsx` (the race's helm control, ADR-0022). The native race loop, its AI boats and its pixel scale are gone: the race is the web race in a WebView. |
| `game/VenuePicker.tsx`, `game/copy.ts`, `persistence/venue.ts` | Race setup in the Race hub (ADR-0005 in the root `DECISIONS.md`): race mode `regatta.race.mode.v1` (simple: auto trim; pro: the learner trims the mainsheet and the jib sheet with the sliders or the wheels of Settings > Trainers, and sees the sail state), the shore switch `regatta.shore.v1` and the venue `regatta.venue.v1`. The web race reads them; the shore and the bay are drawn there. |
| `data/` | **Content barrel.** JSON twins of the web `src/data/*`, re-exported typed. |
| `i18n/` | `context.tsx` (`useI18n`, 7 langs), `languages.ts` (`legacyPick`), device locale. |
| `persistence/` | AsyncStorage hooks (bootcamp, checklist, race-history, units, `analytics-consent.ts`, ...). |
| `review/` | `review-prompt.ts`: App Store rating prompt after real wins (see section 1). |
| `home/` | v3 Home and Menu progress: `copy.ts` (app-only strings, 7 languages, "N of TOTAL" / "Label: N" counts), `continue.ts` (`resolveContinue`: which sailing course and lesson the Continue card offers, from the bookmark; `homeStepEvidence`: package 9, the card shows only after a meaningful step, a lesson or a sail theory check passed, rule in `src/lib/product/home-entry.ts`; a radio or motorboat bookmark is never the continuation), `useLearningSnapshot.ts` (re-reads bootcamp evidence, sail course, bookmark and race history on every focus). Photos: `assets/design/*.jpg`, resized from the site gallery (`public/gallery/regatta-2025`, `regatta-2026`); `home-hero.jpg` is the drone photo of Home (`app/index.tsx`: value line, one "Start from scratch" or the Continue card, a quiet "Go straight to a race", SRC and sternik as quiet entrances). `hub-*.jpg` are frames of the real 3D scene at the top of Learn, Practice, Race and the Menu (`scripts/capture-hub-scenes.mjs`, 960 x 480). |
| `bootcamp/learning-guide.ts`, `FoundationScene.tsx` | Three module groups, eight goals, seven new three-state diagrams and localized explanations. The first lesson keeps the wind pilot. Turn lessons use concrete practice tasks. |
| `bootcamp/MiniTask.tsx` | In-lesson mini task (package 24): the same rules, text and drawing as the site (`src/lib/learning/mini-task.ts`, `src/data/foundation-mini-tasks.ts`), result in `regatta.progress.bootcamp.minitask.v1`, separate from quiz and done evidence. |
| `bootcamp/lesson-position.ts`, `ReturnToLesson.tsx` | Persist step and diagram separately from grades; validate `fromLesson`; native header returns to the same lesson from practice. |
| `bootcamp/status.ts` | Lesson state from evidence: `passed` needs a passed quiz (>= 70%) or, for a lesson without a quiz, an explicit done mark; the legacy "completed" key means viewed. `nextBootcampLesson`, `passedLessonIds`. |
| `persistence/learning-bookmark.ts` | `regatta.learning.bookmark.v1`: last course (bootcamp, sails, radio, motor) and lesson, written on focus by the course screens, plus `positions` (last lesson per course), so an overview visit keeps the unfinished lesson and IDs never cross courses; unknown IDs degrade to the course. |
| `persistence/serial.ts` | One queue for the learning-progress keys: reads and read-merge-writes run in order, so an early write cannot replace stored history and a screen re-reading on focus sees writes queued before it. Bootcamp, quiz and bookmark IO go through it. |
| `navigation/tabs.ts` | Native tab model over the shared catalog: Home, Learn, Practice, Race, Menu (`/menu`); `tabForPath` puts reference pages under Menu. `/library` redirects to `/menu`. |
| `courses/tones.ts` | Paper tones for the points-of-sail wheel and course cards (the shared data keeps its web colours). |
| `sailing/` | `SailingCourseScreen.tsx`: четыре раскрываемых модуля с графикой, цели всех 13 уроков и шаги understand / check / try. `lesson-position.ts` последовательно сохраняет шаг и вариант схемы через AsyncStorage. `LineBench.tsx` использует общую механику стенда; `SavePractice.tsx` сохраняет только завершенный результат. `checkpoint-storage.ts` обслуживает два фиксированных назначения WebView: снимок тренажера и результаты упражнений с объединением записей. Теория хранится отдельно; просмотр и переходы не дают оценку. Возврат из практики: параметр lesson с проверкой по каталогу и native-кнопка в SimWebView. |
| `lessons/` | v3 lesson template (ADR-0015), two original pilots plus seven foundation diagrams (ADR-0018): `pilots.ts` (which lessons use it, goal / situation / explanation / mistake copy in 7 languages, shared template words), `LessonBlocks.tsx` (intro, annotated image, drawing, "How it works" row, explanation, mistake), `graphics/drawings.ts` (TS port of the Codex kit's `drawings.js` for the two pilots plus seven foundation lessons; original pilot exports are byte-checked against the kit exports in `__tests__/fixtures/codex-graphics`; the one change is the wind-direction boom on the leeward side), `graphics/layout.ts` (contain rectangle, markers in percent of the full image, closeup window), `graphics/scenes.ts` (state names, notes, spoken descriptions, key and limit per drawing), `graphics/photos.ts` (annotated images with the kit's points). Images: `assets/lessons/` with `SOURCES.md` (provenance, AI or not, what the image cannot be used for). |
| `courses/tack.ts` | `tackForHeading`: the tack from the heading measured clockwise from where the wind comes from. With the wind from the top the left half of the wheel is starboard tack and the right half port; head to wind and dead downwind return null (there the mainsail side decides). The wheel's captions take their halves from it; `__tests__/points-of-sail-tack.test.tsx` checks it against vector geometry. |
| `test-utils.tsx`, `test-settle.ts` | Test helpers, not app code: `renderWithProviders` (safe area + i18n) and `settleProgress` (waits inside act until the progress queue and its state updates have landed). |
| `replay/`, `leaderboard/`, `onboarding/` | feature helpers. (The old `multiplayer/` mock client, room codes and `persistence/recent-rooms.ts` were removed 2026-10-19: multiplayer is the live web room.) |

**Content is DUPLICATED, not live-imported:** web `src/data/*.ts` (source of truth) ->
`mobile/scripts/sync-content.ts` -> `mobile/src/data/*.json` -> `mobile/src/data/index.ts`.
CI guard `npm run sync-content:check` fails if stale. (ADR-0003 plans a shared package.)

---

## 5. "Where do I change X?" cookbook

| To change ... | Edit |
|---|---|
| **Points-of-Sail / wind-courses diagram** (the wheel) | `mobile/src/design-system/components/PointsOfSailDiagram.tsx` (the visual) + `mobile/app/courses/index.tsx` (the screen wrapper, readouts, cards, and the tacking and jibing procedures from the synced `maneuvers`) |
| Polar/VPP curve data | `mobile/src/courses/polar.ts` |
| Simulator scene / cockpit | `mobile/app/simulator/index.tsx` + `mobile/src/simulator/*` (helpers) + `SkiaYacht.tsx` |
| The yacht glyph (top-down) | `mobile/src/design-system/components/SkiaYacht.tsx` |
| Race / game | `mobile/app/game/index.tsx` + `mobile/src/game/*` |
| Colors / spacing / theme | `mobile/src/design-system/tokens.ts` |
| Any lesson/rule/racing diagram | the matching `*Diagram.tsx` in `design-system/components/` |
| Text content (lessons, rules, glossary) | web `src/data/*.ts`, then `npm run sync-content` |
| Translations | `mobile/src/i18n/*` (+ `tp()`/`legacyPick` at call sites) |
| AI chat / coach behaviour | WEB `src/app/api/ai-chat/route.ts` + `coach/route.ts` (mobile just calls them) |

---

## 6. Known design issues / web-vs-app parity

- **Points of Sail (courses):** the MOBILE diagram historically drew a **polar
  performance curve** ("whale") + concentric speed rings + a drag-to-steer boat on top
  of the colored sectors, and the screen was built as an interactive polar (heading
  readout, wind-strength selector). The WEB is a **clean static sector wheel** (colored
  point-of-sail sectors, a boat glyph per sector, course names on the rim, degree marks,
  LEWY/PRAWY HALS, tap a sector for detail). Target: mobile should match the web -
  remove the polar curve + speed rings + drag-polar, keep the clean sectors. (Tracked
  here; see `PointsOfSailDiagram.tsx`.)
- **Solo race (`/game`):** the web race in a WebView (`game/SharedRaceHost.tsx`),
  so physics, rivals, rounding and collisions are the site's. The native race
  loop with its own pixel scale is gone (`WEB_VS_APP_PARITY.md`).
- Other parity notes live in `WEB_VS_APP_PARITY.md`; open work is in
  `docs/BACKLOG.md` (the native trainer parity page was removed 2026-11-02: the
  native trainer is only the offline fallback, ADR-0011).

---

## 7. Verification checklist (before saying a mobile change is done)

1. On a branch cut from `main` (the old `app` branch is historical, see section 0).
2. `cd mobile && npx tsc --noEmit` clean; `npm run lint`; `npm test`.
3. Build + run on the iOS Simulator (`npx expo run:ios`) and **screenshot the actual
   screen** - do not trust the code alone. A visual change is only "done" when seen
   on-device.
4. For a release: bump version + buildNumber, archive, upload, confirm the build shows
   in TestFlight (`mobile/scripts/asc-state.mjs` / App Store Connect).

## 2026-10-25 native correction flow, updated source28October

- `mobile/src/navigation/ActivityBack.tsx` provides a labelled44px exit with a contextual hub when no native history exists. `mobile/src/navigation/sailing-entry.ts` accepts only installed trainer/lesson routes and bounded query parameters.
- `mobile/src/simulator/SimWebView.tsx` now shows the day AppSurface header while loading or failed, owns a validated return to the lesson, and permits scrolling in reserved content panels. Canvas and wheels own their own pointer gestures.
- `mobile/src/course/OfflineRadioCourse.tsx` boots explicit free practice or course intent. Shared route/exit contract: `src/lib/radio-navigation.ts`. Practice first item goes directly to the radio; Learn continues the course with view=course.
- `mobile/app/multiplayer/index.tsx` is the actual combined lobby/race surface; its native frame follows AppSurface and the five main tabs do not consume cockpit space.
- `mobile/app/simulator/index.tsx` retains the simplified recovery trainer with overlays moved to a reserved scrollable dock. Wheels do not acquire a second rudder; core physics is unchanged.
- Pure foundation sources are canonical in `src/data/bootcamp-quiz.ts`, `src/data/foundation-guide.ts` and `src/lib/learning/foundation-drawings.ts`. The old mobile modules re-export them; mobile-only practice routes remain native.
- Focused contracts: `mobile/__tests__/activity-back.test.tsx`, `mobile/__tests__/sailing-navigation.test.ts`, `mobile/__tests__/radio-course-host.test.tsx`. Installed UI evidence remains separate in `docs/audits/2026-10-25/corrections.md`.

## Versioned replay entry before physical emission

- `mobile/src/replay/entry.ts` classifies absent records, historical pixel rows,
  validated world snapshots and unsupported/corrupt world payloads. A rejected
  webRace never enters the pixel renderer. Existing history is never rewritten.
- `mobile/__tests__/replay-entry.test.tsx` covers27 classifier/route cases,
  all3 physical profiles, unchanged storage bytes, actual Back/history fallback,
  asynchronous ID changes and read failure.
- `mobile/src/replay/ReplayUnavailable.tsx` owns the common saved-race notice
  for replay and Coach, with five text resources in all seven languages and a
  real native Back/history fallback.
- `mobile/__tests__/coach-entry.test.tsx` covers22 cases: known world records
  use local analysis, unsupported/corrupt world data never reaches pixel course
  lookup or the remote Coach, and late requests cannot overwrite a new race.

The replay and Coach notice has RU/EN/PL/ES/FR/DE/IT adaptations. The existing Button
provides a48px minimum. This is source/test evidence; installed native acceptance
and playable physical races remain separate. saveNativeRace explicitly refuses
new physical emission until result classes and the engine are ready.

## Prepared native race classification, before physical activation

`mobile/src/persistence/race-record-presentation.ts` projects historical pixel/world, explicit registered and unavailable records separately. `race-native.ts` prepares raw finish plus penalty without changing saved provenance; null remains absent authority through the actual shared bridge. The physical writer remains OFF. M5 step 7: the web race loop now keys every record on the race context, so with switch A a finished metric race posts its snapshot with `raceContext` (legacy snapshots stay without it), the PB command with the metric comparison, and race rows the bridge already carries: the best time under `ctx:physical-cruiser-v1:...`, the metric ghost (decimated to `GHOST_MAX_SAMPLES`, so a long race fits the bridge) and the home row; no new storage key, so `RACE_WEB_STORAGE_KEYS` is unchanged. A full medal row now refuses a new course instead of evicting one, which build 74's validator accepts. Mocked-switch test: `mobile/__tests__/race-native-metric.test.ts`. M5 step 8: the multiplayer screen title reads `QUICK_ONLINE_RACE` (`src/data/quick-online-race.ts`). `race-history.ts` journals actual reads and awaited serial clear without private IDs or trajectories. Real History and Leaderboard now project once per stable history array through `mobile/src/leaderboard/race-records.ts`; old score PBs retain their section, registered PBs compare adjusted time only within the same class/mode/conditions, and unavailable records stay visible without ranking. Shared seven-language names and conditions live in `src/lib/race-record-copy.ts`, also used by the historical course registry. `mobile/src/components/RaceRecordDetails.tsx` renders the authoritative time components. Actual-route, seven-language and memoization tests are in `mobile/__tests__/race-list-consumers.test.tsx`. Next installed UI and native PB finish acknowledgement remain pending in `docs/audits/2026-10-26/physical-consumers-harness.md`.
