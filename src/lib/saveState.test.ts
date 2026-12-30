import { describe, expect, it } from "vitest";
import { saveStateOf } from "./saveState";

describe("saveStateOf", () => {
  it.each([
    [true, null, "unsaved"],
    [true, false, "unsaved"],
    [true, true, "unsaved"],
    [false, true, "uncommitted"],
    [false, false, "committed"],
    [false, null, "saved"],
  ] as const)("unsaved text %s and changed in Git %s is %s", (dirty, changed, expected) => {
    expect(saveStateOf(dirty, changed)).toBe(expected);
  });
});
