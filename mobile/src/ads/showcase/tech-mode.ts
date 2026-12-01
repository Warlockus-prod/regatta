import { useSyncExternalStore } from 'react';

/**
 * Technical mode of the Ads showcase. Off: ad places carry only the «Ad» mark, as they
 * would in a real app. On: every place also shows its request panel (SDK, endpoint,
 * place id, the server answer). Kept in memory like the SDK choice: the showcase always
 * opens clean, so screenshots never catch ids by accident.
 */
let techMode = false;
const listeners = new Set<() => void>();

export function setTechMode(next: boolean): void {
  if (next === techMode) return;
  techMode = next;
  listeners.forEach((listener) => listener());
}

export function useTechMode(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => techMode,
    () => techMode,
  );
}
