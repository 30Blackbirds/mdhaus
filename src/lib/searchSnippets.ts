export interface SearchSnippet {
  line: number;
  before: string;
  match: string;
  after: string;
}

const CHARS_BEFORE = 24;
const CHARS_AFTER = 40;

/** The first lines that contain `query`, cut down to the text around the match. */
export function findSnippets(source: string, query: string, limit = 2): SearchSnippet[] {
  const needle = query.trim().toLowerCase();
  if (needle.length === 0) {
    return [];
  }

  const snippets: SearchSnippet[] = [];
  const lines = source.split("\n");
  for (let index = 0; index < lines.length && snippets.length < limit; index += 1) {
    const text = lines[index]!;
    const start = text.toLowerCase().indexOf(needle);
    if (start === -1) {
      continue;
    }
    const end = start + needle.length;
    snippets.push({
      line: index + 1,
      before: text.slice(Math.max(0, start - CHARS_BEFORE), start).trimStart(),
      match: text.slice(start, end),
      after: text.slice(end, end + CHARS_AFTER).trimEnd(),
    });
  }
  return snippets;
}
