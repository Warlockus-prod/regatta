import { describe, expect, it } from "vitest";
import { formatGameScreenMessage, parseGameScreenMessage } from "./game-screen-message";

describe("game-screen message between a page and the app", () => {
  it("round-trips both flags", () => {
    expect(parseGameScreenMessage(formatGameScreenMessage(true))).toBe(true);
    expect(parseGameScreenMessage(formatGameScreenMessage(false))).toBe(false);
  });
  it("ignores every other message", () => {
    for (const m of ["ready", "scene-ready", '{"type":"race-water","on":true}', '{"type":"game-screen","on":"yes"}', '{"type":"game-screen"', `{"type":"game-screen","on":true,"x":"${"a".repeat(80)}"}`]) {
      expect(parseGameScreenMessage(m)).toBeNull();
    }
  });
});
