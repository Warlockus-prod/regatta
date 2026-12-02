import { SHOWCASE_SCENES } from "../../src/ads/showcase/scenes";
import { useTechMode } from "../../src/ads/showcase/tech-mode";
import { useShowcaseText } from "../../src/ads/showcase/text";
import { useBoardFeed } from "../../src/ads/useBoardFeed";
import { placement } from "../../src/ads/vox-placements";
import { useI18n } from "../../src/i18n/context";
import { SimWebView } from "../../src/simulator/SimWebView";

const OFFLINE_SAILING = require("../../assets/sailing-offline.html");
const SCENE = SHOWCASE_SCENES.find((scene) => scene.id === "harbour")!;
/** Only the billboard takes the SSP's ad: 16:9, the in-game place 640x360. */
const PLACES = [placement("inGameBoard640x360").placeId];

/**
 * Showcase scene "Harbour in 3D" (owner 2026-12-02): the bundled 3D page (web route /ads,
 * mode=harbour) with ads on a bridge, rooftops, shop signs, a café, buses and a kiosk.
 * Each surface counts its own views; the billboard asks Hybrid through the same board
 * feed as the floating board. In technical view the page shows the figures of each place.
 */
export default function AdsHarbourScene() {
  const { tl } = useI18n();
  const text = useShowcaseText();
  const techMode = useTechMode();
  const feed = useBoardFeed(PLACES);
  return <SimWebView path="/ads" title={tl(SCENE.title)} query={{ mode: "harbour", tech: techMode ? "1" : "0" }}
    offlineSource={OFFLINE_SAILING} fallbackRoute="/ads" fallbackLabel={text.back}
    onOfflineMessage={(message, inject) => { feed.handle(message, inject); }} />;
}
