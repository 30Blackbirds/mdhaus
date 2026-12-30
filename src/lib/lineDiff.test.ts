import { describe, expect, it } from "vitest";
import { diffHunks } from "./lineDiff";

const song = Array.from({ length: 20 }, (_, index) => `line ${index + 1}`);
const changed = (...numbers: number[]) =>
  song.map((line, index) => (numbers.includes(index + 1) ? `${line}!` : line)).join("\n");
const shown = (newText: string) =>
  diffHunks(song.join("\n"), newText).map((hunk) => [hunk[0]!.text, hunk[hunk.length - 1]!.text]);

describe("diffHunks", () => {
  it("is empty without changes", () => {
    expect(shown(changed())).toEqual([]);
  });

  it("shows two unchanged lines around a change", () => {
    expect(shown(changed(10))).toEqual([["line 8", "line 12"]]);
  });

  it("separates changes that are far apart and joins close ones", () => {
    expect(shown(changed(3, 15))).toEqual([
      ["line 1", "line 5"],
      ["line 13", "line 17"],
    ]);
    expect(shown(changed(8, 11))).toEqual([["line 6", "line 13"]]);
  });

  it("stops at the ends of the file", () => {
    expect(shown(changed(1, 20))).toEqual([
      ["line 1", "line 3"],
      ["line 18", "line 20!"],
    ]);
  });
});
