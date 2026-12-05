import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import { EncodingType, readAsStringAsync } from "expo-file-system/legacy";
import { Image, Platform } from "react-native";

/**
 * Where the packaged file can be read. An Android release build keeps it in res/raw and
 * resolves the require() to a bare resource name ("assets_sternikoffline"), which no file
 * reader opens: expo-asset copies that resource into the app cache (on the device, no
 * network) and gives its file:// address.
 */
async function readableAssetUri(asset: number): Promise<string | undefined> {
  const uri = Image.resolveAssetSource(asset)?.uri;
  if (Platform.OS !== "android" || !uri || !/^[a-z0-9_]+$/.test(uri)) return uri;
  try {
    const [local] = await Asset.loadAsync(asset);
    return local?.localUri ?? undefined;
  } catch {
    throw new Error("course-asset-read");
  }
}

/** Read packaged content, never download a course before its first opening. */
export async function loadLocalCourseHtml(asset: number): Promise<string> {
  const uri = await readableAssetUri(asset);
  if (!uri) throw new Error("course-asset-unresolved");
  if (!/^(?:file|assets?|content):/.test(uri)) throw new Error("course-asset-remote");
  let html: string;
  try {
    html = await new File(uri).text();
  } catch (error) {
    // SDK54 expo-file-system19.0.23 incorrectly requests WRITE permission in
    // iOS File.text(), even for the read-only application bundle. The legacy
    // UTF8 reader checks READ permission and reads this same packaged URI.
    const rawCode = error && typeof error === "object" && "code" in error ? error.code : undefined;
    const nativeCode = typeof rawCode === "string" && /^[a-zA-Z0-9_.-]{1,64}$/.test(rawCode) ? rawCode : "unknown";
    console.warn("[local-course] asset-reader-fallback", { reader: "legacy-utf8", nativeCode, scheme: uri.slice(0, uri.indexOf(":")) });
    try {
      html = await readAsStringAsync(uri, { encoding: EncodingType.UTF8 });
    } catch {
      throw new Error("course-asset-read");
    }
  }
  if (!html.trim() || html.length > 16 * 1024 * 1024) throw new Error("course-asset-invalid");
  return html;
}
