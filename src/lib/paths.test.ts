import { describe, expect, it } from "vitest";

import { basename, dirname, displayFolder, isInside, relativePath } from "./paths";

describe("paths", () => {
  it("splits a path into folder and name", () => {
    expect(basename("/a/b/c.md")).toBe("c.md");
    expect(dirname("/a/b/c.md")).toBe("/a/b");
    expect(basename("c.md")).toBe("c.md");
    expect(dirname("c.md")).toBe("");
  });

  it("makes a path relative only when the file is inside the folder", () => {
    expect(relativePath("/work/notes/a.md", "/work")).toBe("notes/a.md");
    expect(relativePath("/work/a.md", "/work/")).toBe("a.md");
    expect(relativePath("/workshop/a.md", "/work")).toBe("/workshop/a.md");
    expect(relativePath("/work/a.md", null)).toBe("/work/a.md");
    expect(isInside("/workshop/a.md", "/work")).toBe(false);
    expect(isInside("/work/a.md", "/work")).toBe(true);
  });

  it("shows the folder below the workspace, or the parent for outside files", () => {
    expect(displayFolder("/work/notes/a.md", "/work")).toBe("notes");
    expect(displayFolder("/work/a.md", "/work")).toBe("");
    expect(displayFolder("/other/place/a.md", "/work")).toBe("place");
  });
});
