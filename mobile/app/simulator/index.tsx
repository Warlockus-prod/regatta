import { Redirect, useLocalSearchParams } from "expo-router";

/**
 * Old links to the native trainer (bookmarks, an older lesson build). The app
 * now has one trainer for each name (audit 2026-11-28, finding 10): a drill
 * opens in the Trainer, where the six steering drills now live, and a plain
 * link opens the steering trainer, the same page as the website's /simulator.
 */
export default function LegacySimulator() {
  const params = useLocalSearchParams<Record<string, string | string[]>>();
  const drill = Array.isArray(params.drill) ? params.drill[0] : params.drill;
  return <Redirect href={{ pathname: drill ? "/simulator-v3" : "/simulator-v1", params }} />;
}
