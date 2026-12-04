import { SHOWCASE_SCENES } from "../../src/ads/showcase/scenes";
import { useTechMode } from "../../src/ads/showcase/tech-mode";
import { useShowcaseText } from "../../src/ads/showcase/text";
import { useI18n } from "../../src/i18n/context";
import { SimWebView } from "../../src/simulator/SimWebView";

const OFFLINE_SAILING = require("../../assets/sailing-offline.html");
const SCENE = SHOWCASE_SCENES.find((scene) => scene.id === "sponsored")!;

/**
 * Showcase scene "Sponsored race": the same 3D harbour (mode=sponsored) dressed in a
 * made-up sponsor's colours, with its banner on the bridge, its marks on the course and
 * a countdown to the start. A direct deal: the creatives ship with the race, so this
 * screen sends no ad request at all.
 */
export default function AdsSponsoredScene() {
  const { tl } = useI18n();
  const text = useShowcaseText();
  const techMode = useTechMode();
  return <SimWebView path="/ads" title={tl(SCENE.title)} query={{ mode: "sponsored", tech: techMode ? "1" : "0" }}
    offlineSource={OFFLINE_SAILING} fallbackRoute="/ads" fallbackLabel={text.back} />;
}
