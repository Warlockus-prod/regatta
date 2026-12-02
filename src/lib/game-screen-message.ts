// Rule R-46, point 6 and docs/design/UNIFIED-STANDARD.md (rule E-3): a web page
// tells the app when it shows a game screen (a boat or a 3D scene on the whole
// screen, controls over it), so the app treats every such module the same way:
// the phone may turn, the frame gives the page the bottom edge, and turned the
// native header steps aside. Pure string helpers, shared by the page
// (src/features/trainer-controls/SceneStage.tsx) and the app
// (mobile/src/simulator/SimWebView.tsx), so both sides read one format.

export const GAME_SCREEN_TYPE = "game-screen";

/** The message a page posts when its game screen appears (`on`) or goes away. */
export function formatGameScreenMessage(on: boolean): string {
  return JSON.stringify({ type: GAME_SCREEN_TYPE, on });
}

/** The flag of a game-screen message, or null for any other message. */
export function parseGameScreenMessage(message: string): boolean | null {
  if (typeof message !== "string" || message.length > 64 || !message.startsWith(`{"type":"${GAME_SCREEN_TYPE}"`)) return null;
  try {
    const data = JSON.parse(message) as { type?: unknown; on?: unknown };
    return data.type === GAME_SCREEN_TYPE && typeof data.on === "boolean" ? data.on : null;
  } catch { return null; }
}
