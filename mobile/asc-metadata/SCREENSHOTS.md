# App Store screenshots

## Current set for 1.7.6 (uploaded to version 1.7.6 on 2026-12-01, read back 8/8 and 7/7 COMPLETE)

The 1.7.5 set below with Manoeuvres in 3D: iPhone `06-manoeuvre` is replaced
and the iPad set gains `07-manoeuvre`, placed fourth, after
`03-lesson-telltales`. Every other frame is the 1.7.5 file, unchanged.

Captured from the Release simulator build of 1.7.6 (95), source
`claude/app-next` `0f8edd17`, English UI, status bar 9:41, on iPhone 18 Pro
Max (iOS 27, 1320 x 2868) and iPad Pro 13-inch M5 (iOS 27, 2064 x 2752):
"Alongside: onshore wind" a few seconds after the start, camera behind the
yacht, Slow ahead, the dashed berth ahead by the pontoon. Caption as in 1.7.5:
MANOEUVRES, "Master mooring / in the wind".

Framing: the 1.7.5 frame of the same device is the template (navy gradient,
outline, bezel, shadow and the hard-edged screen corners read from it). The
capture is scaled into the screen area (iPhone 1000 x 2172 at 160,602; iPad
1500 x 2000 at 282,608) with Lanczos; outside the screen the result is
identical to the template. The iPhone frame keeps the template's caption
pixel for pixel. The iPad caption is lettered in Chromium with Source Sans 3
from `mobile/assets/fonts` (eyebrow Semibold 51 px, tracking 0.2 em, top
179.6 px, colour `#5cd6ec`; lines Bold 123 px on a 133 px pitch, tracking
0.5 px, first line box at 272.2 px), parameters fitted so that re-lettering
the iPad `02-trim` caption lands within 1 to 2 px of the original. One manifest
pass is enough (9 and 7 images fit the limit of 10):

```sh
node scripts/asc-upload-screenshots.mjs --version 1.7.6 --manifest asc-metadata/screenshots/manifest-1.7.6.json
node scripts/asc-upload-screenshots.mjs --version 1.7.6 --manifest asc-metadata/screenshots/manifest-1.7.6.json --apply --replace
```

## Set for 1.7.5 (uploaded to version 1.7.5 on 2026-11-24, both passes applied and read back)

Live check 2026-11-24: 1.7.4 is READY_FOR_SALE and still shows the old
frames (Home of build 42 plus four older screens, including the white web
anatomy page and a Back button labelled "index"). The repository frames
below replace them. Positioning: the boat simulator and understanding the
sail first, exams last.

Captured from a Release build of 1.7.4 (93), source `claude/app-next`
`79838993`, English UI, status bar 9:41, on iPhone 18 Pro Max (iOS 27,
1320 x 2868) and iPad Pro 13-inch M5 (iOS 27, 2064 x 2752). Each frame is
the capture in a phone/tablet outline under a two-line caption on navy
(Source Sans 3 from `mobile/assets/fonts`). One English set serves every
locale through the App Store fallback.

| iPhone 6.9 (`iphone-6.9/en/`) | Caption | iPad 13 (`ipad-13/en/`) |
| --- | --- | --- |
| 01-yacht3d | Sail a real yacht in 3D | 01-inspect-sailing |
| 02-trim | Trim the sails, feel the speed | 02-trim |
| 03-steer | Learn to steer by the wind | (not used: iPad layout clipped) |
| 04-lesson-telltales | Understand every line and sail | 03-lesson-telltales |
| 05-inspect-sailing | See how the wind fills the sail | |
| 06-manoeuvre | Master mooring in the wind | |
| 07-race-hub | Race bots and friends in 3D | 05-race-hub |
| 08-radio | SRC radio and skipper exams | 06-radio |
| | From first steps to exam prep | 04-learn-hub |

Upload needs two passes because the uploader keeps all old images until the
new ones are COMPLETE and a set holds at most ten: first
`manifest-1.7.5-step1.json` (five per set replace the five old), then
`manifest-1.7.5.json` (reuses those five, adds the rest). Both need version
1.7.5 to exist in PREPARE_FOR_SUBMISSION. Dry-run each first:

```sh
node scripts/asc-upload-screenshots.mjs --version 1.7.5 --manifest asc-metadata/screenshots/manifest-1.7.5-step1.json
node scripts/asc-upload-screenshots.mjs --version 1.7.5 --manifest asc-metadata/screenshots/manifest-1.7.5.json
```

Then repeat each with `--apply --replace`. Run from `mobile/`.

## Verified inventory, 2026-10-24 (history)

The live App Store Connect check of version 1.7.0 at
17:14:33 UTC found PREPARE_FOR_SUBMISSION and eight metadata locales.
Only the primary locale, en-US, owns screenshot sets:

| ASC display family | Existing assets | Accepted portrait sizes used here |
| --- | --- | --- |
| APP_IPHONE_67 | 5 COMPLETE | 1320 x 2868 or 1290 x 2796 |
| APP_IPAD_PRO_3GEN_129 | 5 COMPLETE | 2064 x 2752 or 2048 x 2732 |

The first image in both sets is named 01-home-build42.png. Its MD5 matches the
tracked old Home capture exactly. The other eight remote images were inventoried
but their current pixels were not independently reviewed. The COMPLETE state
means Apple processed an image; it does not confirm the full submission size
requirements or the accuracy of its content.

The repository contains ten English source PNGs, not seventy localized captures:

- screenshots/iphone-6.9/en/: 01-home, 02-bootcamp, 03-simulator,
  04-anatomy and 05-checklist, all 1320 x 2868.
- screenshots/ipad-13/en/: the same five filenames, all 2064 x 2752.

These source images show the historical interface. The simulator source shows
the old flat view, and the anatomy source shows the old photo/diagram screen.
Do not present these files as screenshots of build 59. The September 8 update
changed only Home to build 42 and preserved the other four remote images per set.
The old capture script, scripts/asc-screenshots.mjs, also describes historical
routes, device assumptions and manual language setup. It does not verify a
localized build 59 capture automatically.

The other seven metadata locales have no independent screenshot sets. They use
the primary-language screenshots according to App Store Connect's localization
fallback. This is separate from the application's seven UI languages. Do not
claim that localized screenshots have already been captured.

## Release 1.7.0 capture plan

Capture the actual installed candidate after the native clean-install and
upgrade checks. Start with three honest frames in each existing English set:

| Order | File | Required visible content |
| --- | --- | --- |
| 1 | 01-home.png | Current Home and its real learning/navigation entries |
| 2 | 02-pro-3d.png | Running solo 3D race in Pro, yacht visible, wheels and manual sail controls legible |
| 3 | 03-src-radio.png | Working SRC radio and a readable task in the reserved panel |

A fourth current learning frame may be added after review. Do not fabricate
progress, show a permission dialog, or describe unavailable speech as ready.
Use the English UI, with no debugging overlays or test fixtures visible. Keep
three or four frames per family rather than expanding to seventy assets.

The prepared capture devices are iPhone 18 Pro Max, 1320 x 2868, and iPad Pro
13-inch (M5), 2064 x 2752. Retain full-resolution opaque PNGs. The selected ASC
families are the existing API identifiers above, even though the source device
marketing names are 6.9-inch and 13-inch.

Apple's current specification also lists the medium Dynamic Island iPhone
sizes 1179 x 2556 and 1206 x 2622. The live version has no APP_IPHONE_61 set.
Confirm required/scaled placements in ASC's View All Sizes before submission;
the two existing COMPLETE sets alone are not proof of that final requirement.
If ASC asks for another family, capture and review that family explicitly.
The replacement tool does not silently create missing sets.

The carousel order is the manifest order, applied through the screenshot
relationship API. Filename sorting is not relied upon. There is no per-image
caption field in this uploader. Any marketing caption must be baked into a
reviewed image; bare native captures need no invented caption overlay.

## Safe replacement tool

Run from mobile/. The uploader validates all local images before authentication,
then checks the live app ID, bundle ID, exact existing iOS version and
PREPARE_FOR_SUBMISSION state. Every selected locale and family must already
exist. There is no implicit English locale, version, folder scan, version
creation, review cancellation or submission operation.

Create a manifest next to the new reviewed captures, for example:

```json
{
  "appId": "6768134329",
  "bundleId": "com.icoffio.regatta",
  "version": "1.7.0",
  "sets": [
    {
      "locale": "en-US",
      "family": "APP_IPHONE_67",
      "files": [
        "iphone/01-home.png",
        "iphone/02-pro-3d.png",
        "iphone/03-src-radio.png"
      ]
    },
    {
      "locale": "en-US",
      "family": "APP_IPAD_PRO_3GEN_129",
      "files": [
        "ipad/01-home.png",
        "ipad/02-pro-3d.png",
        "ipad/03-src-radio.png"
      ]
    }
  ]
}
```

Paths are relative to the manifest, or absolute local paths. Files must be
opaque 8-bit RGB/grayscale PNGs (an all-opaque alpha channel is accepted), have the selected family's supported dimensions,
and be distinct within each set. New files are reserved with deterministic
content-addressed filenames containing the full local MD5. This permits retry
without duplicating matching completed or uncommitted uploads.

```sh
node scripts/asc-upload-screenshots.mjs --version 1.7.0 --manifest /absolute/path/screenshots59.json
node --test scripts/asc-upload-screenshots.test.mjs
```

The first command is a dry run. It performs GET requests only and writes a local
report next to the manifest. Inspect the selected locale/family, desired order,
checksums and old IDs before applying. An explicit --report path is also accepted.
Once the six actual frames are reviewed and release authorization covers the
update, the operator applies that same manifest:

```sh
node scripts/asc-upload-screenshots.mjs --version 1.7.0 --manifest /absolute/path/screenshots59.json --apply --replace
```

The tool uploads all desired images in all selected sets, commits their MD5,
then waits up to ten minutes for every image to become COMPLETE. Before any old
image is deleted it rechecks the app/version and the selected set memberships.
A changed set, upload/processing failure, checksum mismatch or timeout retains
all old images. Only the initial old IDs in explicitly selected sets can be
deleted; unrelated locales, families and previews are untouched. The tool then
sets and verifies the exact desired order and checksums.

There must be enough free slots to upload before deletion: existing count plus
new reservations cannot exceed ten per set. This release's five old plus three
new images fit. A failed or expired matching reservation requires inspection;
the tool refuses to silently delete it. Retry transient failures with the same
manifest and unchanged files. Completed uploads are reused; an interrupted final
ordering can be retried without uploading again. The local report records the
snapshot and last successful stage. It contains no JWT or signed upload URL.

No new build 59 screenshots have been applied by this documentation/tooling
change. Capture, native review and the explicit apply are separate release steps.

## Apple references

- [Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications)
- [Localize app information](https://developer.apple.com/help/app-store-connect/manage-app-information/localize-app-information)
- [Manage your App Store assets](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-your-app-store-assets/)
- [Uploading assets to App Store Connect](https://developer.apple.com/documentation/appstoreconnectapi/uploading-assets-to-app-store-connect)
