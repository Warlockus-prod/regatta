// Demo creatives for the harbour's ad surfaces, painted on a canvas: no image
// files, no network (the offline bundle and the CSP allow only our own assets).
// Brands are made up or our own; a real ad comes from the SSP in the app, and only
// the billboard takes one (harbour-plan.ts). Words follow the app language.

import type { Language } from "../../../lib/product/catalog";
import { harbourCopy, creativeCopy } from "./copy";

export type CreativeId = "billboard" | "bridge" | "cup" | "shop" | "gelato" | "cafe" | "bus" | "flag" | "kiosk" | "buoy";

export interface CreativeSpec { readonly width: number; readonly height: number }

/** Pixel size of each creative; the ratio is the surface's ratio. */
export const CREATIVE_SIZES: Readonly<Record<CreativeId, CreativeSpec>> = {
  billboard: { width: 1280, height: 720 },
  bridge: { width: 2048, height: 256 },
  cup: { width: 2048, height: 256 },
  shop: { width: 1024, height: 256 },
  gelato: { width: 768, height: 256 },
  cafe: { width: 1024, height: 192 },
  bus: { width: 1024, height: 256 },
  flag: { width: 160, height: 640 },
  kiosk: { width: 512, height: 768 },
  buoy: { width: 512, height: 256 },
};

const NAVY = "#0d2a4a";
const SEA = "#1f6f8b";
const SAND = "#f3e3c3";
const WHITE = "#ffffff";
/** The made-up sponsor's colour. */
export const SPONSOR = "#f4845f";

function sail(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + h * 0.62, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - h * 0.06, y + h * 0.16);
  ctx.lineTo(x - h * 0.06, y + h);
  ctx.lineTo(x - h * 0.42, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - h * 0.5, y + h * 1.04, h * 1.2, h * 0.08);
}

/** Text that shrinks to `maxWidth`: German and French lines run longer than Russian ones. */
function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color: string, weight = 700, align: CanvasTextAlign = "left", maxWidth = Infinity) {
  let px = size;
  const font = () => `${weight} ${px}px "Source Sans 3", "Helvetica Neue", Arial, sans-serif`;
  ctx.font = font();
  while (px > size * 0.5 && ctx.measureText(value).width > maxWidth) { px -= 2; ctx.font = font(); }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  const r = h / 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.fill();
}

type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number, lang: Language) => void;

const PAINTERS: Record<CreativeId, Painter> = {
  // A charter offer: sunset sea, a white sail, a price.
  billboard(ctx, w, h, lang) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#f7b267");
    sky.addColorStop(0.55, SPONSOR);
    sky.addColorStop(0.56, "#235f7a");
    sky.addColorStop(1, "#0f3550");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255, 236, 200, 0.9)";
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.5, h * 0.16, Math.PI, 0);
    ctx.fill();
    sail(ctx, w * 0.74, h * 0.12, h * 0.36, WHITE);
    text(ctx, creativeCopy.charter[lang], 70, h * 0.2, 64, WHITE, 600, "left", w * 0.56);
    text(ctx, creativeCopy.week[lang], 70, h * 0.36, 104, WHITE, 800, "left", w * 0.6);
    text(ctx, creativeCopy.price[lang], 70, h * 0.52, 104, "#ffe08a", 800, "left", w * 0.56);
    pill(ctx, 70, h * 0.7, 560, 100, WHITE);
    text(ctx, creativeCopy.where[lang], 350, h * 0.7 + 50, 46, NAVY, 700, "center", 500);
  },
  // Our own house ad across the bridge: the race.
  bridge(ctx, w, h, lang) {
    ctx.fillStyle = NAVY;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#00b4d8";
    ctx.fillRect(0, h - 22, w, 22);
    sail(ctx, 120, 34, 150, WHITE);
    text(ctx, "Week to Regatta", 260, h * 0.36, 78, WHITE, 800);
    text(ctx, creativeCopy.race[lang], 260, h * 0.7, 62, "#bfe9f5", 600, "left", w - 840);
    pill(ctx, w - 520, 64, 420, 120, "#00b4d8");
    text(ctx, creativeCopy.go[lang], w - 310, 124, 62, NAVY, 800, "center", 380);
  },
  // The sponsor's banner on the bridge during its race.
  cup(ctx, w, h, lang) {
    ctx.fillStyle = SPONSOR;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = NAVY;
    ctx.fillRect(0, h - 22, w, 22);
    sail(ctx, 120, 34, 150, WHITE);
    text(ctx, harbourCopy.cup[lang], 260, h * 0.36, 86, WHITE, 800, "left", w - 400);
    text(ctx, creativeCopy.series[lang], 260, h * 0.7, 56, NAVY, 700, "left", w - 400);
  },
  shop(ctx, w, h, lang) {
    ctx.fillStyle = NAVY;
    ctx.fillRect(0, 0, w, h);
    sail(ctx, 90, 40, 140, "#ffcf56");
    text(ctx, "SAIL SHOP", 200, h * 0.4, 110, WHITE, 800);
    text(ctx, creativeCopy.gear[lang], 204, h * 0.78, 48, "#ffcf56", 600, "left", w - 240);
  },
  gelato(ctx, w, h, lang) {
    ctx.fillStyle = "#ffd6e0";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2ec4b6";
    ctx.fillRect(0, 0, w, 28);
    ctx.fillRect(0, h - 28, w, 28);
    text(ctx, "Gelato Blu", w / 2, h * 0.45, 120, "#e63973", 800, "center");
    text(ctx, creativeCopy.ice[lang], w / 2, h * 0.76, 44, "#0d3b66", 600, "center", w - 60);
  },
  // The valance of the café awning: stripes with the name.
  cafe(ctx, w, h) {
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 2 ? WHITE : "#1d7a5f";
      ctx.fillRect((i * w) / 16, 0, w / 16 + 1, h);
    }
    pill(ctx, w * 0.22, h * 0.14, w * 0.56, h * 0.72, WHITE);
    text(ctx, "Marina Café", w / 2, h * 0.5, 96, "#1d7a5f", 800, "center");
  },
  // Our course on the side of a bus.
  bus(ctx, w, h, lang) {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "#00b4d8");
    g.addColorStop(1, SEA);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    text(ctx, creativeCopy.course[lang], 60, h * 0.36, 84, WHITE, 800, "left", w - 120);
    text(ctx, creativeCopy.lessons[lang], 62, h * 0.74, 40, SAND, 600, "left", w - 120);
  },
  flag(ctx, w, h, lang) {
    ctx.fillStyle = SPONSOR;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    text(ctx, creativeCopy.flag[lang], 0, 0, 74, WHITE, 800, "center", h - 40);
    ctx.restore();
  },
  // A portrait poster on a kiosk by the quay.
  kiosk(ctx, w, h, lang) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#9ad1d4");
    g.addColorStop(1, SEA);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    sail(ctx, w * 0.52, h * 0.16, h * 0.3, WHITE);
    text(ctx, creativeCopy.regatta[lang], w / 2, h * 0.66, 92, WHITE, 800, "center", w - 40);
    text(ctx, creativeCopy.saturday[lang], w / 2, h * 0.76, 46, NAVY, 700, "center", w - 40);
    pill(ctx, w * 0.1, h * 0.84, w * 0.8, 70, WHITE);
    text(ctx, creativeCopy.signUp[lang], w / 2, h * 0.84 + 35, 36, NAVY, 700, "center", w * 0.74);
  },
  // The flag on a sponsor's mark.
  buoy(ctx, w, h, lang) {
    ctx.fillStyle = SPONSOR;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = WHITE;
    ctx.fillRect(0, h - 26, w, 26);
    text(ctx, creativeCopy.brand[lang], w / 2, h * 0.44, 110, WHITE, 800, "center", w - 40);
  },
};

/** Paints one creative; null where there is no DOM (tests, server). */
export function paintCreative(id: CreativeId, lang: Language): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const { width, height } = CREATIVE_SIZES[id];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  PAINTERS[id](ctx, width, height, lang);
  return canvas;
}

/** Window rows of a facade: glass, shutters and the wall between. */
export function paintFacade(wall: string, floors: number, bays: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 64 * bays;
  canvas.height = 96 * floors;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let f = 0; f < floors; f++) {
    for (let b = 0; b < bays; b++) {
      const x = b * 64 + 18;
      const y = f * 96 + 22;
      ctx.fillStyle = "#3d5566";
      ctx.fillRect(x, y, 28, 50);
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.fillRect(x + 3, y + 3, 10, 44);
      ctx.fillStyle = (b + f) % 3 ? "#2f6f73" : "#8a5a3c";
      ctx.fillRect(x - 9, y, 8, 50);
      ctx.fillRect(x + 29, y, 8, 50);
      ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
      ctx.fillRect(x - 10, y + 52, 48, 5);
    }
  }
  return canvas;
}
