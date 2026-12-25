import { describe, expect, it } from "vitest";

import { fileReference, isAiAppId, isAiMode } from "./aiReference";

describe("fileReference", () => {
  it("refers to the file relative to the open folder", () => {
    expect(fileReference("/work/notes/a.md", "/work")).toBe("@notes/a.md");
  });

  it("adds the selected lines", () => {
    const at = (from: number, to: number) => fileReference("/work/a.md", "/work", { from, to });
    expect(at(19, 23)).toBe("@a.md#L19-23");
    expect(at(19, 19)).toBe("@a.md#L19");
  });

  it("uses the full path without a folder", () => {
    expect(fileReference("/work/a.md", null)).toBe("@/work/a.md");
  });
});

describe("AI settings", () => {
  it("accepts only known apps and modes", () => {
    expect(isAiAppId("cursor")).toBe(true);
    expect(isAiAppId("Terminal")).toBe(false);
    expect(isAiMode("open")).toBe(true);
    expect(isAiMode(undefined)).toBe(false);
  });
});
