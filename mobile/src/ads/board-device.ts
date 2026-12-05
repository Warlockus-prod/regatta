import { Dimensions, Platform } from "react-native";
import type { BoardDevice } from "./board-feed";

type AndroidConstants = { Manufacturer?: string; Model?: string; Release?: string };

const androidConstants = () => (Platform as { constants?: AndroidConstants }).constants ?? {};

/**
 * The same device block VOX SDK sends in `mobileSdk`, so the in-game board, which asks the
 * SSP itself, looks like the SDK on each platform. iOS (VOX SDK DeviceInfo.swift): platform 2,
 * maker "apple", model "iphone" or "ipad". Android (vox-sdk-android DeviceInfo.kt): platform 1,
 * model "android", the real model in deviceSubModel, osVersion = the Android release ("14").
 * deviceType 1 phone / 2 tablet, screen in pixels.
 */
export function boardDevice(): BoardDevice {
  const { width, height, scale } = Dimensions.get("screen");
  const ios = Platform.OS === "ios";
  const tablet = ios ? Boolean((Platform as { isPad?: boolean }).isPad) : Math.min(width, height) >= 600;
  const screen = { screenWidthPixels: Math.round(width * scale), screenHeightPixels: Math.round(height * scale) };
  if (ios) {
    return { platform: 2, deviceType: tablet ? 2 : 1, deviceManufacturer: "apple", deviceModel: tablet ? "ipad" : "iphone", os: "ios", osVersion: String(Platform.Version).toLowerCase(), ...screen };
  }
  const android = androidConstants();
  return {
    platform: 1,
    deviceType: tablet ? 2 : 1,
    deviceManufacturer: (android.Manufacturer ?? "").toLowerCase(),
    deviceModel: "android",
    deviceSubModel: (android.Model ?? "").toLowerCase(),
    os: "android",
    osVersion: android.Release ?? String(Platform.Version),
    ...screen,
  };
}

/** The SSP request's User-Agent as VOX SDK sends it: "iOS SDK", or "<maker> <model>; Android <release>" (NetworkModule.kt). */
export function boardUserAgent(): string {
  if (Platform.OS === "ios") return "iOS SDK";
  const android = androidConstants();
  return `${android.Manufacturer ?? ""} ${android.Model ?? ""}; Android ${android.Release ?? String(Platform.Version)}`.trim();
}
