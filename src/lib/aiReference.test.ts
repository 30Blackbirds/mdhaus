import { describe, expect, it } from "vitest";

import { AI_APPS, fileReference, fileText, isAiAppId, isAiMode } from "./aiReference";

describe("fileReference", () => {
  it("refers to the file relative to the open folder", () => {
    expect(fileReference("/work/notes/a.md", "/work")).toBe("notes/a.md");
  });

  it("adds the selected lines in the way the AI reads them", () => {
    const at = (from: number, to: number, style: "anchor" | "at" | "plain") =>
      fileReference("/work/a.md", "/work", { from, to }, style);
    expect(at(19, 23, "anchor")).toBe("@a.md#L19-23");
    expect(at(19, 19, "anchor")).toBe("@a.md#L19");
    expect(at(19, 23, "at")).toBe("@a.md lines 19-23");
    expect(at(19, 19, "plain")).toBe("a.md line 19");
  });

  it("uses the full path without a folder", () => {
    expect(fileReference("/work/a.md", null)).toBe("/work/a.md");
  });
});

describe("fileText", () => {
  it("has the place on top, and only the selected lines", () => {
    const text = (lines?: { from: number; to: number }) =>
      fileText("/work/a.md", "/work", "Intro\nVerse\nChorus\nOutro", lines);
    expect(text()).toBe("a.md:\n\nIntro\nVerse\nChorus\nOutro");
    expect(text({ from: 2, to: 3 })).toBe("a.md lines 2-3:\n\nVerse\nChorus");
  });
});

describe("AI settings", () => {
  it("lists the apps by name, and favours none", () => {
    const names = AI_APPS.flatMap(({ name }) => name ?? []);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
  });

  it("accepts only known apps and modes", () => {
    expect(isAiAppId("cursor")).toBe(true);
    expect(isAiAppId("Terminal")).toBe(false);
    expect(isAiMode("open")).toBe(true);
    expect(isAiMode(undefined)).toBe(false);
  });
});
