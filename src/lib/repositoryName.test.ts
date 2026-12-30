import { describe, expect, it } from "vitest";
import { repositoryName } from "./repositoryName";

describe("repositoryName", () => {
  it.each([
    ["docs", "docs"],
    ["  Riff Arkivet ", "riff-arkivet"],
    ["Øvelokale på Ærø", "oevelokale-paa-aeroe"],
    ["Größe & Café", "groesse-cafe"],
    ["../docs", "docs"],
    ["docs.git", "docs"],
    ["v1.2_notes", "v1.2_notes"],
    ["..", ""],
    ["🎸", ""],
  ])("turns %s into %s", (text, name) => {
    expect(repositoryName(text)).toBe(name);
  });
});
