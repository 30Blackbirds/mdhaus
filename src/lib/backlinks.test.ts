import { describe, expect, it } from "vitest";

import { findBacklinksForFile } from "./backlinks";

const TARGET = "/work/riff.md";

function backlinks(sources: Record<string, string>) {
  return findBacklinksForFile(TARGET, sources, [TARGET, ...Object.keys(sources)]);
}

describe("findBacklinksForFile", () => {
  it("returns the linking line as plain text", () => {
    const [entry] = backlinks({ "/work/set.md": "# Set\n\n- [ ] Play [[riff|the riff]] twice\n" });
    expect(entry).toEqual({
      path: "/work/set.md",
      label: "set.md",
      line: "Play the riff twice",
    });
  });

  it("ignores links inside code and the file itself", () => {
    expect(backlinks({ "/work/code.md": "`[[riff]]`", [TARGET]: "[[riff]]" })).toEqual([]);
  });
});
