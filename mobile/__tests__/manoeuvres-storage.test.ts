jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

import AsyncStorage from "@react-native-async-storage/async-storage";
import { MANOEUVRES_GHOST_PREFIX, MANOEUVRES_MESSAGE_MAX_CHARS, MANOEUVRES_STORAGE_BRIDGE_SCRIPT, MANOEUVRES_WEB_STORAGE_KEY, isManoeuvresGhostText, isManoeuvresStoreText, parseManoeuvresStorageEntries, persistManoeuvresStorage, readManoeuvresRows } from "../src/persistence/manoeuvres-web-storage";
import { invalidateNativeDataEpoch, nativeDataEpoch } from "../src/persistence/data-epoch";
import { sailingNativeDestination } from "../src/navigation/sailing-entry";
import { destinations } from "../../src/lib/product/catalog";

// Contract: the stars a learner earns in the bundled Manoeuvres page survive an
// app relaunch. The one progress row crosses the bridge to AsyncStorage and only
// a well-formed row does; the Practice hub opens the native screen.
// Same literal as MANOEUVRES_STORAGE_KEY in src/features/manoeuvres/progress.ts.
const KEY = "regatta.manoeuvres.v1";
const row = JSON.stringify({ version: 1, stars: { "alongside-onshore": 3, "spring-off": 1 } });

beforeEach(async () => { await AsyncStorage.clear(); });

it("lets the progress row cross the bridge, persist and be removed", async () => {
  expect(MANOEUVRES_WEB_STORAGE_KEY).toBe(KEY);
  expect(MANOEUVRES_STORAGE_BRIDGE_SCRIPT).toContain(`"${KEY}"`);
  expect(parseManoeuvresStorageEntries({ [KEY]: row })).toEqual({ [KEY]: row });
  await persistManoeuvresStorage({ [KEY]: row });
  expect(await AsyncStorage.getItem(KEY)).toBe(row);
  await persistManoeuvresStorage({ [KEY]: null });
  expect(await AsyncStorage.getItem(KEY)).toBeNull();
});

it("refuses other keys, corrupt rows and out-of-range stars", () => {
  expect(parseManoeuvresStorageEntries({ "regatta.race.ghost.v1": row })).toBeNull();
  expect(parseManoeuvresStorageEntries({ [KEY]: "{not json" })).toBeNull();
  expect(isManoeuvresStoreText(JSON.stringify({ version: 2, stars: {} }))).toBe(false);
  expect(isManoeuvresStoreText(JSON.stringify({ version: 1, stars: { a: 4 } }))).toBe(false);
  expect(isManoeuvresStoreText(JSON.stringify({ version: 1, stars: { a: 0 } }))).toBe(false);
  expect(isManoeuvresStoreText(JSON.stringify({ version: 1, stars: {} }))).toBe(true);
  // The prediction line and ghost choices ride in the same row; nothing else does.
  expect(isManoeuvresStoreText(JSON.stringify({ version: 1, stars: { a: 2 }, view: { prediction: false } }))).toBe(true);
  expect(isManoeuvresStoreText(JSON.stringify({ version: 1, stars: {}, view: { prediction: "no" } }))).toBe(false);
  expect(isManoeuvresStoreText(JSON.stringify({ version: 1, stars: {}, view: { prediction: true, extra: 1 } }))).toBe(false);
  expect(isManoeuvresStoreText(JSON.stringify({ version: 1, stars: {}, view: { prediction: true, ghost: false } }))).toBe(true);
  expect(isManoeuvresStoreText(JSON.stringify({ version: 1, stars: {}, view: { ghost: 1 } }))).toBe(false);
  expect(isManoeuvresStoreText(JSON.stringify({ version: 1, stars: {}, view: {} }))).toBe(false);
  expect(isManoeuvresStoreText(JSON.stringify({ version: 1, stars: {}, note: "x" }))).toBe(false);
  expect(isManoeuvresStoreText("x".repeat(5000))).toBe(false);
});

// Same literal as GHOST_KEY_PREFIX in src/features/manoeuvres/replay.ts.
const GHOST = "regatta.manoeuvres.ghost.v1.alongside-onshore";
const ghost = (extra: Record<string, unknown> = {}) => JSON.stringify({ version: 1, model: 1, stars: 3, time: 61.4, dt: 0.2, track: [-450, -85, 900, -440, -85, 901], ...extra });

it("lets the ghost of a best attempt cross the bridge, persist and be removed", async () => {
  expect(MANOEUVRES_GHOST_PREFIX).toBe("regatta.manoeuvres.ghost.v1.");
  expect(MANOEUVRES_STORAGE_BRIDGE_SCRIPT).toContain(`"${MANOEUVRES_GHOST_PREFIX}"`);
  expect(parseManoeuvresStorageEntries({ [GHOST]: ghost(), [KEY]: row })).toEqual({ [GHOST]: ghost(), [KEY]: row });
  await persistManoeuvresStorage({ [GHOST]: ghost(), [KEY]: row });
  expect(await AsyncStorage.getItem(GHOST)).toBe(ghost());
  expect(await AsyncStorage.getItem(KEY)).toBe(row);
  await persistManoeuvresStorage({ [GHOST]: null });
  expect(await AsyncStorage.getItem(GHOST)).toBeNull();
  // The longest attempt (600 s at 5 poses a second, every number at its widest) fits one message.
  const long = ghost({ time: 600, track: Array.from({ length: 3 * 3001 }, (_, i) => (i % 3 === 2 ? 3599 : -99999)) });
  expect(isManoeuvresGhostText(long)).toBe(true);
  expect(JSON.stringify({ type: "manoeuvres-storage", entries: { [GHOST]: long } }).length).toBeLessThan(MANOEUVRES_MESSAGE_MAX_CHARS);
});

it("gives the page the stars row and every valid ghost, and leaves corrupt rows out", async () => {
  expect(await readManoeuvresRows()).toEqual({ [KEY]: null });
  await AsyncStorage.multiSet([[KEY, row], [GHOST, ghost()], [`${MANOEUVRES_GHOST_PREFIX}buoy-sail`, "{broken"], ["regatta.race.ghost.v1", "x"]]);
  expect(await readManoeuvresRows()).toEqual({ [KEY]: row, [GHOST]: ghost() });
});

it("refuses ghost rows that are not a pose track, and keys outside the Manoeuvres rows", () => {
  for (const bad of [ghost({ stars: 0 }), ghost({ dt: 0.1 }), ghost({ time: 900 }), ghost({ track: [1, 2] }), ghost({ track: [0, 0, 0.5, 1, 1, 1] }),
    ghost({ note: "x" }), ghost({ model: 0 }), "{nope"]) expect(isManoeuvresGhostText(bad)).toBe(false);
  expect(parseManoeuvresStorageEntries({ "regatta.manoeuvres.ghost.v1.": ghost() })).toBeNull();
  expect(parseManoeuvresStorageEntries({ "regatta.manoeuvres.ghost.v1.Bad_Id": ghost() })).toBeNull();
  expect(parseManoeuvresStorageEntries({ [GHOST]: row })).toBeNull();
  expect(parseManoeuvresStorageEntries({ [GHOST]: ghost(), "regatta.other": "x" })).toBeNull();
});

it("does not write after a global clear started", async () => {
  const ticket = nativeDataEpoch();
  invalidateNativeDataEpoch();
  await expect(persistManoeuvresStorage({ [KEY]: row }, ticket)).rejects.toThrow("stale-manoeuvres-storage");
  expect(await AsyncStorage.getItem(KEY)).toBeNull();
});

it("is reachable from the app's Practice hub", () => {
  expect(destinations.find(d => d.id === "manoeuvres")).toMatchObject({ section: "practice", native: "/manoeuvres" });
  expect(sailingNativeDestination("/manoeuvres")).toBe("/manoeuvres");
});
