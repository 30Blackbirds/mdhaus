const HEADING = /^H[1-6]$/;

/** Where the eyes rest: a little above the middle of the window. */
export const READING_HEIGHT = 0.4;

/** The parts of a document that are lit or dimmed: every block, and every item of a list. */
export function readingParts(article: Element): HTMLElement[] {
  return [...article.children].flatMap((child) =>
    ["UL", "OL"].includes(child.tagName) ? [...child.children] : [child],
  ) as HTMLElement[];
}

/** What is read at a time: one part, together with the headings right above it. */
export function readingStops(parts: HTMLElement[]): HTMLElement[][] {
  const stops: HTMLElement[][] = [];
  let headings: HTMLElement[] = [];
  for (const part of parts) {
    if (part.tagName === "HR") {
      continue;
    }
    headings.push(part);
    if (!HEADING.test(part.tagName)) {
      stops.push(headings);
      headings = [];
    }
  }
  return headings.length > 0 ? [...stops, headings] : stops;
}

export interface ReadingView {
  scrollTop: number;
  /** How far it can scroll. */
  scrollMax: number;
  height: number;
  /** Where the text starts and ends, measured from the top of the scrolled content. */
  start: number;
  end: number;
}

/**
 * The place in the document that is being read. It rests at the same height in the window, but moves
 * to the first line at the top of the document and to the last line at the end, so all can be reached.
 */
export function readingLine({ scrollTop, scrollMax, height, start, end }: ReadingView): number {
  if (scrollMax <= 0) {
    return start;
  }
  const rest = height * READING_HEIGHT;
  const ease = Math.min(height / 2, scrollMax / 2);
  const between = (edge: number, distance: number) =>
    edge + (rest - edge) * Math.max(0, Math.min(1, distance / ease));
  const fromTop = between(start, scrollTop);
  const fromEnd = between(end - scrollMax, scrollMax - scrollTop);
  return scrollTop + (scrollTop < scrollMax / 2 ? fromTop : fromEnd);
}
