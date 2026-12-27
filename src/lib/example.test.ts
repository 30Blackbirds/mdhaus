import { describe, expect, it } from "vitest";
import { createCommands } from "../commands/registry";
import { createTestContext } from "../commands/testContext";
import { messages } from "../i18n";
import { SUPPORTED_LOCALES, type Locale } from "../i18n/types";
import { exampleFiles } from "./example";
import { renderMarkdown } from "./markdown";
import { listWorkspaceTags } from "./tags";

const commands = createCommands(createTestContext());

const pagesIn = (locale: Locale) =>
  exampleFiles(locale, commands, (key) => {
    const text = key
      .split(".")
      .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], messages[locale]);
    if (typeof text !== "string") {
      throw new Error(`No text for ${key}`);
    }
    return text;
  });

describe.each(SUPPORTED_LOCALES)("example project in %s", (locale) => {
  const pages = pagesIn(locale);
  const paths = pages.map(({ path }) => path);

  it("has six pages in order, with names a file can have", () => {
    expect(paths.map((path) => path[0])).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(paths.filter((path) => /[/:\\]/.test(path))).toEqual([]);
  });

  it("uses names from the app and links to pages that exist", async () => {
    for (const { path, content } of pages) {
      const html = await renderMarkdown(content, { workspaceFiles: paths, currentFilePath: path });
      expect(html).not.toMatch(/\{\w+\.\w+\}/);
      expect(html).not.toContain("wikilink--missing");
      for (const [, target] of content.matchAll(/\[\[([^\]|]+)/g)) {
        expect(paths).toContain(`${target}.md`);
      }
    }
  });

  it("shows a tag that is on two pages, a palette and a diagram", async () => {
    const sources = Object.fromEntries(pages.map(({ path, content }) => [path, content]));
    expect(Math.max(...listWorkspaceTags(sources).map(({ count }) => count))).toBe(2);
    expect(pages[4]!.content.match(/:::colors/g)).toHaveLength(2);
    expect(pages[3]!.content).toContain("```mermaid");
  });
});
