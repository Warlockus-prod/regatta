import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/**
 * Technical view of Settings -> Ads (owner 2026-12-01: one switch to go back to the
 * technical screens and back to the showcase). Off, the default: the Ads tab opens the
 * showcase and ad places carry only the «Ad» mark, as they would in a real app. On: the
 * Ads tab opens the format catalogue (SDK switch, place ids, server answers) and every
 * showcase place also shows its request panel. The choice is kept on the device and is
 * swept by Settings -> Data -> Clear all data like every `regatta.` key.
 */
export const TECH_MODE_KEY = 'regatta.ads.view.v1';

let techMode = false;
/** Bumped by every explicit choice, so a late storage read never overrides it. */
let choice = 0;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(next: boolean): void {
  if (next === techMode) return;
  techMode = next;
  listeners.forEach((listener) => listener());
}

export function setTechMode(next: boolean): void {
  choice += 1;
  emit(next);
  AsyncStorage.setItem(TECH_MODE_KEY, next ? 'technical' : 'showcase').catch(() => undefined);
}

/** Reads the saved choice; the hook starts it once, tests may await it. */
export function loadTechMode(): Promise<void> {
  const asked = choice;
  return AsyncStorage.getItem(TECH_MODE_KEY).then(
    (raw) => {
      if (asked === choice) emit(raw === 'technical');
    },
    () => undefined,
  );
}

export function useTechMode(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      loading ??= loadTechMode();
      return () => listeners.delete(listener);
    },
    () => techMode,
    () => techMode,
  );
}
