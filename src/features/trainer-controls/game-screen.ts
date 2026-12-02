'use client';

import { useSyncExternalStore } from "react";
import { formatGameScreenMessage, parseGameScreenMessage } from "@/lib/game-screen-message";

// One breakpoint for every module with a game screen (docs/design/UNIFIED-STANDARD.md,
// rule L-1): below it a phone or tablet gets the TrainerWorkspace game screen (the
// scene on the whole screen, controls over it); from it up the desktop layout of the
// module. The same width as Tailwind's lg, which the Trainer has used since 2026-10.

export const GAME_SCREEN_QUERY = "(max-width: 1023.98px)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(GAME_SCREEN_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const now = () => window.matchMedia(GAME_SCREEN_QUERY).matches;
// The server and the first client render draw the desktop tree; the client switches after hydration.
const onServer = () => false;

/** True on a phone or tablet, where the module shows its game screen. */
export function useGameScreen(): boolean {
  return useSyncExternalStore(subscribe, now, onServer);
}

export const GAME_SCREEN_MESSAGE = { format: formatGameScreenMessage, parse: parseGameScreenMessage };

/** Tells the app that hosts this page (iOS WebView) that a game screen is on screen or gone. */
export function gameScreenMessage(on: boolean) {
  try {
    (window as unknown as { ReactNativeWebView?: { postMessage: (m: string) => void } }).ReactNativeWebView?.postMessage(formatGameScreenMessage(on));
  } catch { /* not inside the app */ }
}
