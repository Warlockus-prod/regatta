import { Image, Platform } from "react-native";

/**
 * A packaged HTML file (`require("../assets/x.html")`) as an address a WebView can open.
 *
 * iOS, and every development build, resolve the require() to a file:// or Metro http://
 * address, which goes through as it is. An Android release build puts the file in
 * res/raw and resolves it to a bare resource name such as "assets_sailingoffline": no
 * WebView can open that, so the page stayed blank. Android's WebView reads raw resources
 * from file:///android_res/raw/<name>.<ext> (the extension is ignored there).
 */
export function bundledHtmlUri(uri: string | undefined, platform: string = Platform.OS): string | undefined {
  if (!uri) return undefined;
  if (platform === "android" && /^[a-z0-9_]+$/.test(uri)) return `file:///android_res/raw/${uri}.html`;
  return uri;
}

/**
 * WebView `source` for a packaged page: a module number or a resolved asset source. Only an
 * Android release resource name changes (to its android_res address); anything else, and
 * every source on iOS, is returned as it was given.
 */
export function bundledHtmlSource<T extends number | { uri?: string }>(source: T, platform: string = Platform.OS): T | { uri: string } {
  if (platform !== "android") return source;
  const uri = typeof source === "number" ? Image.resolveAssetSource(source)?.uri : source.uri;
  const mapped = bundledHtmlUri(uri, platform);
  return mapped && mapped !== uri ? { uri: mapped } : source;
}
