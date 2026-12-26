import { describe, expect, it } from "vitest";
import { SUPPORTED_LOCALES } from "../i18n/types";
import { DOCS_TEMPLATE_IDS, docsFiles } from "./docsTemplates";

describe("docsFiles", () => {
  it.each(SUPPORTED_LOCALES)("links from the front page to every other file in %s", (locale) => {
    for (const template of DOCS_TEMPLATE_IDS) {
      const [front, ...pages] = docsFiles(template, "Riff", locale);
      expect(front!.path).toBe("README.md");
      expect(front!.content).toMatch(/^# Riff\n/);
      const links = [...front!.content.matchAll(/\]\((.+?)\)/g)].map((match) => match[1]);
      expect(links).toEqual(pages.map((page) => page.path));
    }
  });

  it("gives an empty repository a front page and nothing else", () => {
    expect(docsFiles("empty", "Riff", "en").map((file) => file.path)).toEqual(["README.md"]);
  });
});
