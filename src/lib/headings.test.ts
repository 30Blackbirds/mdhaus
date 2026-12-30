import { describe, expect, it } from "vitest";
import { extractHeadings, findHeadingLineNumber } from "./headings";

const titles = (source: string) => extractHeadings(source).map((heading) => heading.text);

describe("document outline", () => {
  it("lists a title that is repeated as the first heading once", () => {
    const source = "---\ntitle: Black Rain\n---\n\n# Black Rain\n\n## Verse\n";
    expect(titles(source)).toEqual(["Black Rain", "Verse"]);
    expect(findHeadingLineNumber(source, "black-rain")).toBe(5);
  });

  it("keeps a title that differs from the first heading", () => {
    expect(titles("---\ntitle: Black Rain\n---\n\n# Demo\n")).toEqual(["Black Rain", "Demo"]);
    expect(titles("---\ntitle: Verse\n---\n\n## Verse\n")).toEqual(["Verse", "Verse"]);
  });
});

describe("code and ids in the outline", () => {
  it("does not take comments and lines in code for headings", () => {
    const source = "# Song\n\n```sh\n# tune\n---\nplay\n```\n\n## Chorus\n";
    expect(extractHeadings(source).map(({ text }) => text)).toEqual(["Song", "Chorus"]);
  });

  it("uses an id that is written after the heading", () => {
    expect(extractHeadings("## Install it {#install}")).toEqual([{ level: 2, text: "Install it", id: "install" }]);
  });
});
