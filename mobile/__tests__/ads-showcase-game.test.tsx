jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("expo-localization", () => ({
  getLocales: () => [{ languageCode: "en", languageTag: "en-US" }],
}));
jest.mock("../assets/sailing-offline.html", () => 123);
jest.mock("../src/i18n/context", () => ({
  useI18n: () => ({ lang: "en", tl: (values: { en: string }) => values.en }),
}));
jest.mock("../src/simulator/SimWebView", () => {
  const React = require("react"); const { View } = require("react-native");
  return { SimWebView: (props: object) => React.createElement(View, { ...props, testID: "local-ads" }) };
});
const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  router: { push: (href: unknown) => mockPush(href), back: () => mockBack() },
}));
jest.mock("../modules/vox-ads", () => ({ VoxAdView: null, VoxAds: null, VoxNativeAd: null, VoxNativeAdContainer: null, lastVoxAdInfo: () => null }));
jest.mock("../modules/vox-prebid", () => ({ VoxPrebid: null, VoxPrebidBannerView: null }));

import { act, fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AdsAppOpenScene from "../app/ads/app-open";
import AdsHarbourScene from "../app/ads/harbour";
import AdsPauseScene from "../app/ads/pause";
import AdsRewardNowScene from "../app/ads/reward-now";
import AdsSponsoredScene from "../app/ads/sponsored";
import { APP_OPEN_TEXT } from "../src/ads/showcase/content/app-open";
import { PAUSE_TEXT } from "../src/ads/showcase/content/pause";
import { REWARD_NOW_TEXT } from "../src/ads/showcase/content/reward-now";
import { setTechMode } from "../src/ads/showcase/tech-mode";
import { SHOWCASE_TEXT } from "../src/ads/showcase/text";
import { placement } from "../src/ads/vox-placements";
import { lightColors } from "../src/design-system/tokens";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const wrap = (node: React.ReactElement) => render(<SafeAreaProvider initialMetrics={metrics}>{node}</SafeAreaProvider>);
const tick = (seconds: number) => {
  for (let i = 0; i < seconds; i++) act(() => { jest.advanceTimersByTime(1000); });
};

beforeEach(() => {
  mockPush.mockClear();
  mockBack.mockClear();
  setTechMode(false);
});
afterEach(() => {
  jest.useRealTimers();
  act(() => setTechMode(false));
});

it("opens the harbour on the bundled 3D page and asks the SSP only for its 16:9 billboard", async () => {
  const fetchMock = jest.fn(async () => ({ status: 204, ok: true, text: async () => "", headers: new Headers() }) as unknown as Response);
  const realFetch = global.fetch;
  global.fetch = fetchMock as unknown as typeof fetch;
  try {
    const host = render(<AdsHarbourScene />).getByTestId("local-ads");
    expect(host.props).toMatchObject({
      path: "/ads", title: "Harbour in 3D", query: { mode: "harbour", tech: "0" },
      offlineSource: 123, fallbackRoute: "/ads", fallbackLabel: SHOWCASE_TEXT.back.en,
    });
    // Nothing is asked before the page says it is ready, then one place: the billboard's.
    expect(fetchMock).not.toHaveBeenCalled();
    host.props.onOfflineMessage(JSON.stringify({ type: "ads.board", action: "ready" }), () => undefined);
    await new Promise((resolve) => setImmediate(resolve));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const request = JSON.parse(decodeURIComponent(String((fetchMock.mock.calls[0] as unknown[])[0]).split("request=")[1]));
    expect(request.placeId).toBe(placement("inGameBoard640x360").placeId);
  } finally {
    global.fetch = realFetch;
  }
});

it("runs the sponsored race on the same page as a direct deal, with no ad request, and passes the technical view", () => {
  const view = render(<AdsSponsoredScene />);
  const host = view.getByTestId("local-ads");
  expect(host.props).toMatchObject({ path: "/ads", title: "Sponsored race", query: { mode: "sponsored", tech: "0" }, offlineSource: 123 });
  expect(host.props.onOfflineMessage).toBeUndefined();
  act(() => setTechMode(true));
  expect(view.getByTestId("local-ads").props.query).toEqual({ mode: "sponsored", tech: "1" });
});

it("shows the 300x250 place on the pause screen only, and the race clock runs only between pauses", () => {
  jest.useFakeTimers();
  const view = wrap(<AdsPauseScene />);
  // Opens paused: the place, marked as an ad, with our own race ad when the server has none.
  expect(view.getByText(PAUSE_TEXT.paused.en)).toBeTruthy();
  expect(view.getByRole("button", { name: SHOWCASE_TEXT.mark.en })).toBeTruthy();
  expect(view.getByText("4:12")).toBeTruthy();
  tick(3);
  expect(view.getByText("4:12")).toBeTruthy();

  fireEvent.press(view.getByText(PAUSE_TEXT.resume.en));
  expect(view.queryByRole("button", { name: SHOWCASE_TEXT.mark.en })).toBeNull();
  expect(view.getByText(PAUSE_TEXT.racing.en)).toBeTruthy();
  tick(2);
  expect(view.getByText("4:14")).toBeTruthy();

  fireEvent.press(view.getByRole("button", { name: PAUSE_TEXT.pause.en }));
  expect(view.getByRole("button", { name: SHOWCASE_TEXT.mark.en })).toBeTruthy();
  fireEvent.press(view.getByText(PAUSE_TEXT.restart.en));
  expect(view.getByText("0:00")).toBeTruthy();
  expect(view.queryByRole("button", { name: SHOWCASE_TEXT.mark.en })).toBeNull();

  fireEvent.press(view.getByRole("button", { name: PAUSE_TEXT.pause.en }));
  fireEvent.press(view.getByText(PAUSE_TEXT.exit.en));
  expect(mockBack).toHaveBeenCalledTimes(1);
});

it("opens the app open ad only from its button and closes it after 5 seconds", () => {
  jest.useFakeTimers();
  const view = wrap(<AdsAppOpenScene />);
  expect(view.queryByText(APP_OPEN_TEXT.continue.en)).toBeNull();
  fireEvent.press(view.getByText(APP_OPEN_TEXT.show.en));
  expect(view.getByText(APP_OPEN_TEXT.continue.en)).toBeTruthy();
  expect(view.getByText("Closes in 5 s")).toBeTruthy();
  expect(view.getByRole("button", { name: SHOWCASE_TEXT.mark.en })).toBeTruthy();
  tick(4);
  expect(view.getByText("Closes in 1 s")).toBeTruthy();
  tick(1);
  expect(view.queryByText(APP_OPEN_TEXT.continue.en)).toBeNull();

  // The countdown waits while the technical sheet is open.
  fireEvent.press(view.getByText(APP_OPEN_TEXT.show.en));
  fireEvent(view.getByRole("button", { name: SHOWCASE_TEXT.mark.en }), "longPress");
  expect(view.getByText(SHOWCASE_TEXT.sheet.title.en)).toBeTruthy();
  tick(8);
  expect(view.getByText(APP_OPEN_TEXT.continue.en)).toBeTruthy();
  fireEvent.press(view.getByText(APP_OPEN_TEXT.continue.en));
  expect(view.queryByText(APP_OPEN_TEXT.continue.en)).toBeNull();
});

it("keeps the app open ad up in the technical view until the button", () => {
  jest.useFakeTimers();
  act(() => setTechMode(true));
  const view = wrap(<AdsAppOpenScene />);
  fireEvent.press(view.getByText(APP_OPEN_TEXT.show.en));
  expect(view.getByText(APP_OPEN_TEXT.held.en)).toBeTruthy();
  tick(10);
  expect(view.getByText(`placeId ${placement("banner320x480").placeId}`)).toBeTruthy();
  fireEvent.press(view.getByText(APP_OPEN_TEXT.continue.en));
  expect(view.queryByText(APP_OPEN_TEXT.held.en)).toBeNull();
});

it("names the reward before the video, and starts the race without the tip when the player says no", () => {
  jest.useFakeTimers();
  const view = wrap(<AdsRewardNowScene />);
  fireEvent.press(view.getByText(REWARD_NOW_TEXT.start.en));
  expect(view.getByText(REWARD_NOW_TEXT.introTitle.en)).toBeTruthy();
  expect(view.getByText("The video starts in 5 s")).toBeTruthy();
  // The modal keeps the app's dark status bar icons: the strip under them stays paper.
  expect(StyleSheet.flatten(view.getByTestId("reward-intro-status").props.style).backgroundColor).toBe(lightColors.bgPrimary);
  fireEvent.press(view.getByText(REWARD_NOW_TEXT.skip.en));
  expect(view.queryByText(REWARD_NOW_TEXT.introTitle.en)).toBeNull();
  expect(view.getByText(REWARD_NOW_TEXT.noTip.en)).toBeTruthy();
  expect(view.queryByText(REWARD_NOW_TEXT.tip.en)).toBeNull();
});

it("plays the video by itself after the 5 second announcement, and grants nothing for a video left early", () => {
  jest.useFakeTimers();
  const view = wrap(<AdsRewardNowScene />);
  fireEvent.press(view.getByText(REWARD_NOW_TEXT.start.en));
  tick(5);
  // The rewarded player: no SDK in Jest, so the frame says so and only "close without reward" remains.
  const forfeit = view.getByRole("button", { name: "Close without reward" });
  fireEvent.press(forfeit);
  expect(view.getByText(REWARD_NOW_TEXT.noTip.en)).toBeTruthy();
  expect(view.queryByText(REWARD_NOW_TEXT.tip.en)).toBeNull();
  fireEvent.press(view.getByText(REWARD_NOW_TEXT.again.en));
  expect(view.getByText(REWARD_NOW_TEXT.start.en)).toBeTruthy();
});
