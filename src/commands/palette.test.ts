import { ref } from "vue";
import { describe, expect, it } from "vitest";
import { messages } from "../i18n";
import paths from "./fixtures/files.da.seed-42.json";
import { buildPaletteGroups, matchesQuery, paletteItemFilePath } from "./palette";
import { createCommands } from "./registry";
import { createTestContext } from "./testContext";

const t = (key: string) =>
  String(key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], messages.da));

const files = paths.map((relativePath) => ({
  path: `/workspace/${relativePath}`,
  name: relativePath.split("/").pop()!,
  relativePath,
}));

function search(query: string, context = createTestContext()) {
  return buildPaletteGroups({ commands: createCommands(context), files, query, t });
}

const labels = (query: string) => search(query).map((group) => group.label);

describe("buildPaletteGroups", () => {
  it("shows every group in order and no files without a query", () => {
    const groups = ["Fil", "AI", "Visning", "Dokument", "Mappe", "Git", "Eksport", "Indstillinger", "Hjælp"];
    expect(labels("")).toEqual(groups);
    expect(labels("  ")).toEqual(groups);
  });

  it("finds commands by title, ignoring case", () => {
    expect(search("GEM SOM").flatMap((group) => group.items.map((item) => item.id))).toEqual(["file.saveAs"]);
  });

  it("finds all commands in a group by the group name", () => {
    const group = search("eksp").find((candidate) => candidate.label === "Eksport");
    expect(group?.items.map((item) => item.id)).toEqual([
      "export.print",
      "export.pdf",
      "export.html",
      "export.toc",
    ]);
  });

  it("finds files by name and by folder", () => {
    const [name] = files;
    const byName = search(name.name).find((group) => group.label === "Gå til fil");
    expect(byName?.items.map((item) => item.detail)).toContain(name.relativePath);

    const folder = "nordlys";
    const expected = files.filter((file) => file.relativePath.startsWith(`${folder}/`));
    const byFolder = search(folder);
    expect(byFolder.map((group) => group.label)).toEqual(["Gå til fil"]);
    expect(byFolder[0].items.map((item) => paletteItemFilePath(item.id))).toEqual(
      expected.map((file) => file.path),
    );
  });

  it("returns nothing when nothing matches", () => {
    expect(search("findes-ikke")).toEqual([]);
  });

  it("hides git commands without a repository and disables commit without changes", () => {
    expect(search("", createTestContext({ hasGitRepo: ref(false) })).map((group) => group.label)).not.toContain("Git");

    const commit = search("commit", createTestContext({ hasChanges: ref(false) }))[0].items[0];
    expect(commit).toMatchObject({ id: "git.commit", disabled: true });
  });

  it("leaves out commands that only make sense as a shortcut", () => {
    const ids = search("").flatMap((group) => group.items.map((item) => item.id));
    expect(ids).not.toContain("help.palette");
    expect(ids).not.toContain("view.closePanel");
  });
});

describe("matchesQuery", () => {
  it("needs every word, in any field and order", () => {
    expect(matchesQuery("storm vinter", ["golden-storm.md", "vinterblod/golden-storm.md"])).toBe(true);
    expect(matchesQuery("storm sommer", ["golden-storm.md", "vinterblod/golden-storm.md"])).toBe(false);
  });

  it("ignores accents", () => {
    expect(matchesQuery("guia", ["Guía"])).toBe(true);
  });
});

describe("paletteItemFilePath", () => {
  it("is null for a command", () => {
    expect(paletteItemFilePath("file.save")).toBeNull();
  });
});
