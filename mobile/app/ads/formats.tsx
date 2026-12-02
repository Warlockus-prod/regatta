import { FormatCatalog } from '../../src/ads/FormatCatalog';
import { useShowcaseText } from '../../src/ads/showcase/text';

/**
 * Settings -> Ads -> Format catalogue: the technical screens reached from the showcase
 * (its last row and the technical sheet). In the technical view the same catalogue is
 * the Ads tab itself (`app/ads/index.tsx`).
 */
export default function AdsFormatsScreen() {
  const showcase = useShowcaseText();
  return <FormatCatalog title={showcase.hub.catalog} />;
}
