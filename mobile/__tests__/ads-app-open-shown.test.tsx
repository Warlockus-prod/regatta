jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("expo-localization", () => ({
  getLocales: () => [{ languageCode: "en", languageTag: "en-US" }],
}));
jest.mock("../src/i18n/context", () => ({
  useI18n: () => ({ lang: "en", tl: (values: { en: string }) => values.en }),
}));
jest.mock("expo-router", () => ({ Stack: { Screen: () => null }, router: { push: jest.fn(), back: jest.fn() } }));
// The SDK 1 bridge is in this build: the place loads only when the test says so.
jest.mock("../modules/vox-ads", () => {
  const React = require("react"); const { View } = require("react-native");
  return {
    VoxAdView: (props: object) => React.createElement(View, { ...props, testID: "vox-ad" }),
    VoxAds: null, VoxNativeAd: null, VoxNativeAdContainer: null, lastVoxAdInfo: () => null,
  };
});
jest.mock("../modules/vox-prebid", () => ({ VoxPrebid: null, VoxPrebidBannerView: null }));

import { act, fireEvent, render } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import AdsAppOpenScene from "../app/ads/app-open";
import { APP_OPEN_TEXT } from "../src/ads/showcase/content/app-open";

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const tick = (seconds: number) => {
  for (let i = 0; i < seconds; i++) act(() => { jest.advanceTimersByTime(1000); });
};

afterEach(() => jest.useRealTimers());

it("counts the app open ad's 5 seconds from the moment the creative is on screen", () => {
  jest.useFakeTimers();
  const view = render(<SafeAreaProvider initialMetrics={metrics}><AdsAppOpenScene /></SafeAreaProvider>);
  fireEvent.press(view.getByText(APP_OPEN_TEXT.show.en));
  // The server has not answered yet: the place is empty and the countdown waits.
  tick(6);
  expect(view.getByText("Closes in 5 s")).toBeTruthy();
  act(() => view.getByTestId("vox-ad").props.onAdLoaded({ nativeEvent: { height: 480 } }));
  tick(4);
  expect(view.getByText("Closes in 1 s")).toBeTruthy();
  tick(1);
  expect(view.queryByText(APP_OPEN_TEXT.continue.en)).toBeNull();
});
