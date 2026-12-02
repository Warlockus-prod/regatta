import { useAdsText } from "../../src/ads/strings";
import { useBoardFeed } from "../../src/ads/useBoardFeed";
import { placement } from "../../src/ads/vox-placements";
import { SimWebView } from "../../src/simulator/SimWebView";

const OFFLINE_SAILING = require("../../assets/sailing-offline.html");
const PLACES = [placement("inGameBoard640x360").placeId, placement("inGame970x250").placeId];

/**
 * In-game format: the bundled 3D yacht scene (web route /ads) with a floating
 * board. VOX SDK 1 renders HTML, a 3D board needs an image, so board-feed.ts
 * asks Hybrid directly on this screen and passes the image to the page.
 */
export default function AdsInGameScreen() {
  const text = useAdsText();
  const feed = useBoardFeed(PLACES);
  return <SimWebView path="/ads" title="Ads" offlineSource={OFFLINE_SAILING}
    fallbackRoute="/ads" fallbackLabel={text.backToFormats}
    onOfflineMessage={(message, inject) => { feed.handle(message, inject); }} />;
}
