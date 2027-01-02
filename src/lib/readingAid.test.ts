import { describe, expect, it } from "vitest";
import { READING_HEIGHT, readingLine, readingParts, readingStops } from "./readingAid";

function stops(html: string): string[][] {
  const article = document.createElement("article");
  article.innerHTML = html;
  return readingStops(readingParts(article)).map((stop) => stop.map((part) => part.textContent!));
}

describe("readingStops", () => {
  it("takes one paragraph or list item at a time, with the headings above it", () => {
    expect(
      stops("<h1>Album</h1><h2>Side A</h2><p>Intro</p><ul><li>Riff</li><li>Solo</li></ul><hr><p>Outro</p>"),
    ).toEqual([["Album", "Side A", "Intro"], ["Riff"], ["Solo"], ["Outro"]]);
  });

  it("keeps what belongs together in one piece", () => {
    expect(stops("<blockquote><p>One</p><p>Two</p></blockquote><ul><li>Riff<ul><li>Lick</li></ul></li></ul>")).toEqual([
      ["OneTwo"],
      ["RiffLick"],
    ]);
  });

  it("includes a heading with nothing below it, and has none without text", () => {
    expect(stops("<p>Intro</p><h2>Encore</h2>")).toEqual([["Intro"], ["Encore"]]);
    expect(stops("")).toEqual([]);
  });
});

describe("readingLine", () => {
  const view = { height: 800, start: 56, end: 4904, scrollMax: 4200 };

  it("starts at the first line, rests above the middle, and ends at the last line", () => {
    expect(readingLine({ ...view, scrollTop: 0 })).toBe(56);
    expect(readingLine({ ...view, scrollTop: 2000 })).toBe(2000 + 800 * READING_HEIGHT);
    expect(readingLine({ ...view, scrollTop: 4200 })).toBe(4904);
  });

  it.each([10, 120, 700, 4200])("never goes back while scrolling down %i pixels", (scrollMax) => {
    const end = scrollMax + 704;
    const lines = Array.from({ length: 101 }, (_, step) =>
      readingLine({ ...view, end, scrollMax, scrollTop: (scrollMax * step) / 100 }),
    );
    expect(lines[0]).toBe(56);
    expect(lines[100]).toBeCloseTo(end);
    expect(lines).toEqual([...lines].sort((left, right) => left - right));
  });

  it("stays at the first line when everything is in the window", () => {
    expect(readingLine({ ...view, scrollMax: 0, scrollTop: 0 })).toBe(56);
  });
});
