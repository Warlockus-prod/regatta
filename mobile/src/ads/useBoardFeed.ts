import { useEffect, useMemo } from "react";
import { Dimensions, Linking } from "react-native";
import { useI18n } from "../i18n/context";
import { boardDevice } from "./board-device";
import { createBoardFeed, readImageAsDataUrl } from "./board-feed";
import { VOX_APP_PAGE_URL } from "./vox-placements";

/**
 * The board feed of a 3D ad scene (the floating board, the harbour billboard): asks
 * Hybrid with the app's address, language, screen and device block, and stops with the
 * screen. `placeIds` in order of preference, as createBoardFeed takes them.
 */
export function useBoardFeed(placeIds: readonly string[]) {
  const { lang } = useI18n();
  const key = placeIds.join(",");
  const feed = useMemo(() => createBoardFeed(key.split(","), {
    fetch: (...args) => fetch(...args),
    readImage: readImageAsDataUrl,
    openUrl: url => Linking.openURL(url),
    browser: () => {
      const { width, height } = Dimensions.get("screen");
      return { url: VOX_APP_PAGE_URL, referrer: "", language: lang, timezoneOffset: new Date().getTimezoneOffset(), screenWidth: Math.round(width), screenHeight: Math.round(height) };
    },
    device: boardDevice,
  }), [key, lang]);
  useEffect(() => () => feed.dispose(), [feed]);
  return feed;
}
