import { createReadStream, promises as fs } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { insertEvent } from "@/lib/db";
import { clientIp } from "@/lib/net";
import { APK_CONTENT_TYPE, APK_FILE_PATTERN, androidDir, parseRange, publicManifest, readAndroidRelease } from "@/lib/android-apk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * /android/latest.json: the newest APK for the app's update check and the page.
 * /android/regatta-<version>-<build>.apk: the file itself from the data volume (any
 * published version, so old links keep working), with byte ranges so a phone can
 * resume a broken download. Only names of that exact shape are served, never a path.
 * Each download that starts at the first byte is counted as `android.download` in /stats.
 */
type Context = { params: Promise<{ file: string }> };

const NOT_FOUND = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

async function manifest(): Promise<Response> {
  const release = await readAndroidRelease();
  if (!release) return NOT_FOUND();
  return Response.json(publicManifest(release), { headers: { "Cache-Control": "public, max-age=300" } });
}

async function apk(req: Request, file: string, withBody: boolean): Promise<Response> {
  const full = path.join(androidDir(), file);
  let size: number;
  try {
    const stat = await fs.stat(full);
    if (!stat.isFile()) return NOT_FOUND();
    size = stat.size;
  } catch {
    return NOT_FOUND();
  }
  const headers: Record<string, string> = {
    "Content-Type": APK_CONTENT_TYPE,
    "Content-Disposition": `attachment; filename="${file}"`,
    "Accept-Ranges": "bytes",
    // A file name never changes its content: a new build gets a new name.
    "Cache-Control": "public, max-age=86400",
  };
  const range = parseRange(req.headers.get("range"), size);
  if (range === "invalid") return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
  const start = range ? range.start : 0;
  const end = range ? range.end : size - 1;
  headers["Content-Length"] = String(end - start + 1);
  if (range) headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  if (withBody && start === 0) countDownload(req, file);
  const body = withBody ? (Readable.toWeb(createReadStream(full, { start, end })) as ReadableStream<Uint8Array>) : null;
  return new Response(body, { status: range ? 206 : 200, headers });
}

function countDownload(req: Request, file: string) {
  const country = req.headers.get("cf-ipcountry") || req.headers.get("x-country-code");
  const sid = /(?:^|;\s*)regatta_sid=([A-Za-z0-9_-]{8,64})/.exec(req.headers.get("cookie") ?? "")?.[1];
  insertEvent({
    evt: "android.download",
    path: "/android",
    sessionId: sid,
    ua: req.headers.get("user-agent") ?? undefined,
    ip: clientIp(req),
    country: country && country.length === 2 ? country.toUpperCase() : undefined,
    referrer: req.headers.get("referer") ?? undefined,
    meta: { file },
  });
}

async function handle(req: Request, ctx: Context, withBody: boolean): Promise<Response> {
  const { file } = await ctx.params;
  if (file === "latest.json") return manifest();
  if (!APK_FILE_PATTERN.test(file)) return NOT_FOUND();
  return apk(req, file, withBody);
}

export function GET(req: Request, ctx: Context) {
  return handle(req, ctx, true);
}

export function HEAD(req: Request, ctx: Context) {
  return handle(req, ctx, false);
}
