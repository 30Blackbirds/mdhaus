import { describe, expect, it } from "vitest";

import { findSnippets } from "./searchSnippets";

describe("findSnippets", () => {
  it("finds the match without regard to case and keeps the original text", () => {
    expect(findSnippets("intro\n  The Chorus starts", "chorus")).toEqual([
      { line: 2, before: "The ", match: "Chorus", after: " starts" },
    ]);
  });

  it("stops after two lines and one hit per line", () => {
    const found = findSnippets("riff riff\nriff\nriff", "riff");
    expect(found.map((snippet) => snippet.line)).toEqual([1, 2]);
  });

  it("cuts long lines around the match", () => {
    const [snippet] = findSnippets(`${"a".repeat(80)}riff${"b".repeat(80)}`, "riff");
    expect(snippet?.before).toHaveLength(24);
    expect(snippet?.after).toHaveLength(40);
  });

  it("returns nothing for an empty query", () => {
    expect(findSnippets("text", "  ")).toEqual([]);
  });
});
