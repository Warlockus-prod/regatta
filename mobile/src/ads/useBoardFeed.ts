import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Dimensions, Linking } from "react-native";
import { AnalyticsEvent } from "../analytics/events";
import { useAnalytics } from "../analytics/use-analytics";
import { useI18n } from "../i18n/context";
import { boardDevice, boardUserAgent } from "./board-device";
import { createBoardFeed, readImageAsDataUrl } from "./board-feed";
import { adResultProps } from "./measure";
import { VOX_APP_PAGE_URL, VOX_PLACEMENTS } from "./vox-placements";

const BOARD_STATUS = { filled: "loaded", "no-fill": "noFill", failed: "error" } as const;

/**
 * The board feed of a 3D ad scene (the floating board, the harbour billboard): asks
 * Hybrid with the app's address, language, screen and device block, and stops with the
 * screen. `placeIds` in order of preference, as createBoardFeed takes them.
 */
export function useBoardFeed(placeIds: readonly string[]) {
  const { lang } = useI18n();
  const { capture } = useAnalytics();
  const captureRef = useRef(capture);
  useLayoutEffect(() => {
    captureRef.current = capture;
  }, [capture]);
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
    userAgent: boardUserAgent,
    onResult: (placeId, status, ms) => {
      const place = VOX_PLACEMENTS.find(p => p.placeId === placeId && p.key.startsWith("inGame")) ?? VOX_PLACEMENTS.find(p => p.placeId === placeId);
      const props = place ? adResultProps(place, "vox1", { status: BOARD_STATUS[status], ms }) : null;
      if (props) captureRef.current(AnalyticsEvent.AdResult, { ...props, ad_board: true });
    },
  }), [key, lang]);
  useEffect(() => () => feed.dispose(), [feed]);
  return feed;
}
