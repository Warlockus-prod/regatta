import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { serial } from "./serial";
import { nativeDataEpoch, subscribeNativeDataEpoch } from "./data-epoch";

// Manoeuvres keeps its stars in the page's localStorage (src/features/manoeuvres/progress.ts)
// and the ghost of the best attempt of each exercise in a row of its own
// (src/features/manoeuvres/replay.ts). A bundled page runs from a file origin,
// whose storage the app does not rely on, so these rows cross into AsyncStorage
// the way the race rows do (race-web-storage.ts): the screen writes them into
// the page before it runs, and the page posts every change back. The global
// clear removes them with every other "regatta." key (clear-native-data.ts).

export const MANOEUVRES_WEB_STORAGE_KEY = "regatta.manoeuvres.v1";
/** Same literal as GHOST_KEY_PREFIX in src/features/manoeuvres/replay.ts; the exercise id follows. */
export const MANOEUVRES_GHOST_PREFIX = "regatta.manoeuvres.ghost.v1.";
const GHOST_KEY = /^regatta\.manoeuvres\.ghost\.v1\.[a-z0-9-]{1,48}$/;
const MAX_CHARS = 4096;
/** GHOST_MAX_CHARS, GHOST_MAX_SECONDS and GHOST_SAMPLE_SECONDS of replay.ts: a 600 s attempt, 5 poses a second. */
const MAX_GHOST_CHARS = 128 * 1024;
const MAX_GHOST_SECONDS = 600;
const MAX_GHOST_POSES = MAX_GHOST_SECONDS / 0.2 + 2;
/** A message from the page carries one row; a ghost row is the largest. */
export const MANOEUVRES_MESSAGE_MAX_CHARS = MAX_GHOST_CHARS + 1024;
export type ManoeuvresWebStorage = Record<string, string | null>;

export const isManoeuvresGhostKey = (key: string) => GHOST_KEY.test(key);

/** The stored row as the page writes it: version 1, 1-3 stars per exercise id
 * and, once the learner has chosen, the view choices (`view.prediction` and
 * `view.ghost`: the prediction line and the ghost on or off). Nothing else crosses. */
export function isManoeuvresStoreText(value: string): boolean {
  if (value.length > MAX_CHARS) return false;
  try {
    const data = JSON.parse(value) as unknown;
    if (!data || typeof data !== "object" || Array.isArray(data) || (data as { version?: unknown }).version !== 1) return false;
    if (Object.keys(data).some(key => key !== "version" && key !== "stars" && key !== "view")) return false;
    const view = (data as { view?: unknown }).view;
    if (view !== undefined && (!view || typeof view !== "object" || Array.isArray(view) || !Object.keys(view).length
      || Object.entries(view).some(([name, on]) => (name !== "prediction" && name !== "ghost") || typeof on !== "boolean"))) return false;
    const stars = (data as { stars?: unknown }).stars;
    if (!stars || typeof stars !== "object" || Array.isArray(stars)) return false;
    return Object.entries(stars).every(([id, n]) => /^[a-z0-9-]{1,48}$/.test(id) && (n === 1 || n === 2 || n === 3));
  } catch {
    return false;
  }
}

/** A ghost row as the page writes it: the best attempt's pose track (x and y in
 * decimetres, heading in tenths of a degree), its stars and time. Nothing else. */
export function isManoeuvresGhostText(value: string): boolean {
  if (value.length > MAX_GHOST_CHARS) return false;
  try {
    const g = JSON.parse(value) as Record<string, unknown>;
    if (!g || typeof g !== "object" || Array.isArray(g)) return false;
    if (Object.keys(g).some(key => !["version", "model", "stars", "time", "dt", "track"].includes(key))) return false;
    if (g.version !== 1 || !Number.isInteger(g.model) || (g.model as number) < 1 || (g.stars !== 1 && g.stars !== 2 && g.stars !== 3)) return false;
    if (typeof g.time !== "number" || !(g.time > 0) || g.time > MAX_GHOST_SECONDS || g.dt !== 0.2) return false;
    const track = g.track;
    return Array.isArray(track) && track.length >= 6 && track.length % 3 === 0 && track.length <= 3 * MAX_GHOST_POSES
      && track.every(v => Number.isInteger(v) && Math.abs(v as number) <= 100000);
  } catch {
    return false;
  }
}

/** Only the Manoeuvres rows (stars, ghosts), each null (removed) or valid; anything else is refused whole. */
export function parseManoeuvresStorageEntries(raw: unknown): ManoeuvresWebStorage | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const entries: ManoeuvresWebStorage = {};
  for (const [key, value] of Object.entries(raw)) {
    const valid = key === MANOEUVRES_WEB_STORAGE_KEY ? isManoeuvresStoreText : isManoeuvresGhostKey(key) ? isManoeuvresGhostText : null;
    if (!valid) return null;
    if (value !== null && (typeof value !== "string" || !valid(value))) return null;
    entries[key] = value;
  }
  return Object.keys(entries).length ? entries : null;
}

export async function persistManoeuvresStorage(entries: ManoeuvresWebStorage, epoch = nativeDataEpoch()): Promise<void> {
  const valid = parseManoeuvresStorageEntries(entries);
  if (!valid) throw new Error("Invalid manoeuvres storage message");
  await serial(async () => {
    if (epoch !== nativeDataEpoch()) throw new Error("stale-manoeuvres-storage");
    for (const [key, value] of Object.entries(valid)) {
      if (value === null) await AsyncStorage.removeItem(key);
      else await AsyncStorage.setItem(key, value);
    }
  });
}

/** The stored Manoeuvres rows: the stars row (null when absent or corrupt) and every valid ghost row. */
export async function readManoeuvresRows(): Promise<ManoeuvresWebStorage> {
  const keys = (await AsyncStorage.getAllKeys()).filter(isManoeuvresGhostKey);
  const rows = await AsyncStorage.multiGet([MANOEUVRES_WEB_STORAGE_KEY, ...keys]);
  const entries: ManoeuvresWebStorage = {};
  for (const [key, value] of rows) {
    // A corrupt row is not given to the page: it starts without that progress or ghost.
    if (key === MANOEUVRES_WEB_STORAGE_KEY) entries[key] = value !== null && isManoeuvresStoreText(value) ? value : null;
    else if (value !== null && isManoeuvresGhostText(value)) entries[key] = value;
  }
  return entries;
}

/** Reads the stored row once per data epoch. A failed read is not "no progress":
 * the page is not opened (it would save over the stored stars) until a retry succeeds. */
export function useManoeuvresWebStorage() {
  const epoch = useSyncExternalStore(subscribeNativeDataEpoch, nativeDataEpoch, nativeDataEpoch);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ epoch: number; ready: boolean; failed: boolean; entries: ManoeuvresWebStorage }>({ epoch: -1, ready: false, failed: false, entries: {} });
  useEffect(() => {
    let active = true;
    serial(readManoeuvresRows)
      .then(entries => {
        if (!active || epoch !== nativeDataEpoch()) return;
        setState({ epoch, ready: true, failed: false, entries });
      })
      .catch(() => { if (active && epoch === nativeDataEpoch()) setState({ epoch, ready: false, failed: true, entries: {} }); });
    return () => { active = false; };
  }, [epoch, revision]);
  const persist = useCallback(async (entries: ManoeuvresWebStorage) => {
    const ticket = nativeDataEpoch();
    await persistManoeuvresStorage(entries, ticket);
    if (ticket === nativeDataEpoch()) setState(previous => ({ ...previous, entries: { ...previous.entries, ...entries } }));
  }, []);
  const current = state.epoch === epoch;
  return { epoch, ready: current && state.ready, failed: current && state.failed, entries: state.entries, persist,
    retry: () => { setState({ epoch, ready: false, failed: false, entries: {} }); setRevision(value => value + 1); } };
}

/** Installed before the page runs. Rows the app writes in (SimWebView's NATIVE_STORAGE_SYNC_FLAG) are not posted back. */
export const MANOEUVRES_STORAGE_BRIDGE_SCRIPT = `
(function(){
  if(window.__REGATTA_MANOEUVRES_STORAGE_BRIDGE__)return;
  window.__REGATTA_MANOEUVRES_STORAGE_BRIDGE__=true;
  var key=${JSON.stringify(MANOEUVRES_WEB_STORAGE_KEY)},ghost=${JSON.stringify(MANOEUVRES_GHOST_PREFIX)};
  var set=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
  function changed(storage,name,value){
    if(storage!==window.localStorage||(name!==key&&name.indexOf(ghost)!==0)||window.__REGATTA_NATIVE_STORAGE_SYNC__)return;
    var entries={};entries[name]=value;
    window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify({type:"manoeuvres-storage",entries:entries}));
  }
  Storage.prototype.setItem=function(name,value){var old=this.getItem(name);set.call(this,name,value);if(old!==String(value))changed(this,String(name),String(value));};
  Storage.prototype.removeItem=function(name){var old=this.getItem(name);remove.call(this,name);if(old!==null)changed(this,String(name),null);};
})();true;`;
