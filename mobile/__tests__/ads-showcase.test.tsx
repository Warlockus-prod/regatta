jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("expo-localization", () => ({
  getLocales: () => [{ languageCode: "en", languageTag: "en-US" }],
}));
jest.mock("../src/i18n/context", () => ({
  useI18n: () => ({ lang: "en", tl: (values: { en: string }) => values.en }),
}));
const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  router: { push: (href: unknown) => mockPush(href) },
  useLocalSearchParams: () => ({ spot: "split" }),
}));
const mockWeather = jest.fn();
jest.mock("../src/api/weather", () => ({ fetchWeatherNow: (...args: unknown[]) => mockWeather(...args) }));
jest.mock("../modules/vox-ads", () => ({ VoxAdView: null, VoxAds: null, VoxNativeAd: null, VoxNativeAdContainer: null, lastVoxAdInfo: () => null }));
jest.mock("../modules/vox-prebid", () => ({ VoxPrebid: null, VoxPrebidBannerView: null }));

import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AdsAnatomyScene from "../app/ads/anatomy";
import AdsFinishScene from "../app/ads/finish";
import AdsMarinasScene from "../app/ads/marinas";
import AdsWeatherScene from "../app/ads/weather";
import { project } from "../src/ads/showcase/EuropeMap";
import { ANATOMY_PARTS, ANATOMY_TEXT } from "../src/ads/showcase/content/anatomy";
import { BOATS_TEXT, BOAT_STORIES } from "../src/ads/showcase/content/boats";
import { FINISH_BOATS, FINISH_TEXT } from "../src/ads/showcase/content/finish";
import { beaufort, cardinal, coordinates, decimal, seasonRange, windFrom } from "../src/ads/showcase/content/geo";
import { MARINAS_TEXT } from "../src/ads/showcase/content/marinas";
import { MINI_GAME_TEXT } from "../src/ads/showcase/content/mini-game";
import { RESORTS_TEXT, SHOWCASE_RESORTS, resortsInMonth } from "../src/ads/showcase/content/resorts";
import { SHOWCASE_SPOTS, spotForTimeZone } from "../src/ads/showcase/content/spots";
import { WEATHER_TEXT } from "../src/ads/showcase/content/weather";
import { APP_OPEN_TEXT } from "../src/ads/showcase/content/app-open";
import { PAUSE_TEXT } from "../src/ads/showcase/content/pause";
import { REWARD_NOW_TEXT } from "../src/ads/showcase/content/reward-now";
import { SHOWCASE_SCENES } from "../src/ads/showcase/scenes";
import { setTechMode } from "../src/ads/showcase/tech-mode";
import { SHOWCASE_TEXT } from "../src/ads/showcase/text";
import { VOX_PLACEMENTS, placement } from "../src/ads/vox-placements";
import { anatomyParts } from "../src/data";

const LANGS = ["ru", "en", "pl", "es", "fr", "de", "it"] as const;
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const wrap = (node: React.ReactElement) => render(<SafeAreaProvider initialMetrics={metrics}>{node}</SafeAreaProvider>);
const WEATHER = {
  provider: "open-meteo",
  ts: "2026-12-01T14:00:00Z",
  wind: { speedKn: 13.6, dirDeg: 312, gustKn: 18.8 },
  wave: { heightM: 0.6, dirDeg: 300, periodS: 4.2 },
  current: { setKn: 0.3, dirDeg: 135 },
  attribution: "Weather data by Open-Meteo.com (CC BY 4.0).",
};

/** Every object with a `ru` string is a seven-language leaf. */
function leaves(value: unknown, path: string, out: { path: string; leaf: Record<string, unknown> }[] = []) {
  if (Array.isArray(value)) value.forEach((item, i) => leaves(item, `${path}[${i}]`, out));
  else if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.ru === "string") out.push({ path, leaf: record });
    else for (const [key, child] of Object.entries(record)) leaves(child, `${path}.${key}`, out);
  }
  return out;
}

beforeEach(() => {
  mockPush.mockClear();
  mockWeather.mockReset();
  mockWeather.mockResolvedValue({ ok: true, status: 200, data: WEATHER });
  setTechMode(false);
});

it("has every showcase string in all seven languages, with the project typography", () => {
  const all = leaves(
    { SHOWCASE_TEXT, WEATHER_TEXT, MARINAS_TEXT, ANATOMY_TEXT, RESORTS_TEXT, BOATS_TEXT, FINISH_TEXT, MINI_GAME_TEXT, PAUSE_TEXT, APP_OPEN_TEXT, REWARD_NOW_TEXT, SHOWCASE_SCENES, SHOWCASE_SPOTS, SHOWCASE_RESORTS, BOAT_STORIES, FINISH_BOATS },
    "copy",
  );
  expect(all.length).toBeGreaterThan(150);
  const problems: string[] = [];
  for (const { path, leaf } of all) {
    for (const lang of LANGS) {
      const value = leaf[lang];
      if (typeof value !== "string" || value.trim() === "") problems.push(`${path}.${lang} missing`);
      else {
        if (/[\u2013\u2014\u2026\u201c\u201d\u2018\u2019\u201e]/.test(value)) problems.push(`${path}.${lang} typography: ${value}`);
        if (lang !== "ru" && /[\u0400-\u04ff]/.test(value)) problems.push(`${path}.${lang} Cyrillic: ${value}`);
      }
    }
    if (Object.keys(leaf).some((key) => !(LANGS as readonly string[]).includes(key))) problems.push(`${path} extra key`);
  }
  expect(problems).toEqual([]);
});

it("picks the first spot from the phone's time zone and never asks for a location", () => {
  expect(spotForTimeZone("Europe/Warsaw")).toMatchObject({ spot: { id: "sopot" }, matched: true });
  expect(spotForTimeZone("Europe/Zagreb").spot.id).toBe("split");
  expect(spotForTimeZone("Asia/Tokyo")).toMatchObject({ spot: { id: "gocek" }, matched: false });
  expect(spotForTimeZone(undefined).spot.id).toBe("gocek");
  // One time zone leads to one spot only.
  const zones = SHOWCASE_SPOTS.flatMap((spot) => spot.timeZones);
  expect(new Set(zones).size).toBe(zones.length);
  const fs = require("fs") as typeof import("fs");
  const path = require("path") as typeof import("path");
  const config = fs.readFileSync(path.resolve(__dirname, "..", "app.json"), "utf8");
  expect(config).not.toMatch(/NSLocation|expo-location/);
});

it("formats wind, coordinates and seasons the way each language writes them", () => {
  expect(cardinal(312, "ru")).toBe("СЗ");
  expect(cardinal(312, "de")).toBe("NW");
  expect(cardinal(135, "es")).toBe("SE");
  expect(cardinal(225, "fr")).toBe("SO");
  expect(windFrom(312, "en")).toBe("Wind from the north-west");
  expect(windFrom(0, "pl")).toBe("Wiatr z północy");
  expect(beaufort(0.5)).toBe(0);
  expect(beaufort(14)).toBe(4);
  expect(beaufort(17)).toBe(5);
  expect(beaufort(70)).toBe(12);
  expect(decimal(0.6, 1, "ru")).toBe("0,6");
  expect(decimal(0.6, 1, "en")).toBe("0.6");
  expect(coordinates(36.75, 28.94, "ru")).toBe("36,75° с. ш., 28,94° в. д.");
  expect(coordinates(50.76, -1.3, "en")).toBe("50.76° N, 1.30° W");
  expect(seasonRange(5, 10, "ru")).toBe("май - окт");
});

it("draws pins with the projection the map outline was built with", () => {
  // mobile/scripts/build-europe-map.py put Göcek and Lisbon here.
  const gocek = project(36.75, 28.94);
  expect(gocek.x).toBeCloseTo(307.0, 0);
  expect(gocek.y).toBeCloseTo(300.1, 0);
  const lisbon = project(38.69, -9.42);
  expect(lisbon.x).toBeCloseTo(19.4, 0);
  expect(lisbon.y).toBeCloseTo(281.7, 0);
});

it("shows live wind for the asked spot, the skipper's tip and our own ads when the server has none", async () => {
  const view = wrap(<AdsWeatherScene />);
  expect(mockWeather).toHaveBeenCalledWith(43.51, 16.44);
  await waitFor(() => expect(view.getByText("Wind from the north-west")).toBeTruthy());
  expect(view.getByText("14")).toBeTruthy();
  expect(view.getByText("Gusts up to 19 kn · 4 Bft")).toBeTruthy();
  expect(view.getByText(WEATHER_TEXT.tips.moderate.en)).toBeTruthy();
  expect(view.getByText("0.6 m")).toBeTruthy();
  expect(view.getByText("to SE")).toBeTruthy();
  // No SDK in Jest: both places show our own ads, marked as ads, with no ids on screen.
  expect(view.getAllByRole("button", { name: "Ad" })).toHaveLength(2);
  expect(view.getByText(SHOWCASE_TEXT.house.course.title.en)).toBeTruthy();
  const screen = JSON.stringify(view.toJSON());
  for (const p of VOX_PLACEMENTS) expect(screen).not.toContain(p.placeId);
  fireEvent.press(view.getByRole("link", { name: `${SHOWCASE_TEXT.house.race.title.en}. ${SHOWCASE_TEXT.house.race.body.en}` }));
  expect(mockPush).toHaveBeenCalledWith("/race");

  // Switching spots asks for that spot.
  fireEvent.press(view.getByRole("button", { name: "Sopot" }));
  await waitFor(() => expect(mockWeather).toHaveBeenLastCalledWith(54.45, 18.57));
});

it("keeps ids behind a long press on the mark, and shows them on screens in technical mode", async () => {
  const view = wrap(<AdsWeatherScene />);
  await waitFor(() => expect(view.getByText("Wind from the north-west")).toBeTruthy());
  const id = placement("banner300x250").placeId;
  expect(view.queryByText(`placeId ${id}`)).toBeNull();
  fireEvent(view.getAllByRole("button", { name: "Ad" })[0], "longPress");
  expect(view.getByText(SHOWCASE_TEXT.sheet.title.en)).toBeTruthy();
  expect(view.getAllByText(`placeId ${id}`).length).toBeGreaterThan(0);
  expect(view.getByText(SHOWCASE_TEXT.sheet.house.en)).toBeTruthy();
  fireEvent.press(view.getByText(`${SHOWCASE_TEXT.hub.catalog.en} >`));
  expect(mockPush).toHaveBeenCalledWith("/ads/formats");

  act(() => setTechMode(true));
  expect(view.getAllByText(`placeId ${placement("banner320x50").placeId}`).length).toBeGreaterThan(0);
});

it("moves the marina card with the pin and links its weather", async () => {
  const view = wrap(<AdsMarinasScene />);
  await waitFor(() => expect(view.getByText("14 kn, NW")).toBeTruthy());
  fireEvent.press(view.getByRole("button", { name: "Cowes" }));
  expect(view.getByText(SHOWCASE_SPOTS.find((s) => s.id === "cowes")!.about.en)).toBeTruthy();
  await waitFor(() => expect(mockWeather).toHaveBeenLastCalledWith(50.76, -1.3));
  fireEvent.press(view.getByText(MARINAS_TEXT.weatherHere.en));
  expect(mockPush).toHaveBeenCalledWith({ pathname: "/ads/weather", params: { spot: "cowes" } });
});

it("explains each numbered part from the shared anatomy data", () => {
  for (const id of ANATOMY_PARTS) expect(anatomyParts.some((part) => part.id === id)).toBe(true);
  const view = wrap(<AdsAnatomyScene />);
  const keel = anatomyParts.find((part) => part.id === "keel")!;
  fireEvent.press(view.getByRole("button", { name: `${ANATOMY_PARTS.indexOf("keel") + 1}. ${keel.nameEn}` }));
  expect(view.getByText(keel.descEn)).toBeTruthy();
});

it("goes on to the next race of the series even when no full-screen ad can show", () => {
  const view = wrap(<AdsFinishScene />);
  expect(view.getByText(/^Race 1 \/ 3/)).toBeTruthy();
  expect(view.getByText("Bronze · 12:48")).toBeTruthy();
  fireEvent.press(view.getByText(FINISH_TEXT.next.en));
  expect(view.getByText(/^Race 2 \/ 3/)).toBeTruthy();
  expect(view.getByText("Silver · 12:21")).toBeTruthy();
  // The tip is the reward: it stays closed until a video is watched to the end.
  expect(view.queryByText(FINISH_TEXT.tip.en)).toBeNull();
  expect(view.getByText(FINISH_TEXT.offerTitle.en)).toBeTruthy();
});

it("offers every resort in its season only", () => {
  expect(resortsInMonth(10).map((r) => r.id)).not.toContain("masuria");
  expect(resortsInMonth(7)).toHaveLength(SHOWCASE_RESORTS.length);
});
