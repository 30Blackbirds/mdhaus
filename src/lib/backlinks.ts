import { parseWikilinkInner, resolveWikilinkPath } from "./wikilinks";
import { basename } from "./paths";

const WIKILINK_PATTERN = /\[\[([^\]\n]+)\]\]/g;
const CODE_REGION_PATTERN = /(```[\s\S]*?```|`[^`\n]+`)/g;

export interface BacklinkEntry {
  path: string;
  label: string;
  /** The first line that links to the file, without link and list markup. */
  line: string;
}

function lineAt(source: string, index: number): string {
  const start = source.lastIndexOf("\n", index - 1) + 1;
  const end = source.indexOf("\n", index);
  return source.slice(start, end === -1 ? undefined : end);
}

function plainLine(line: string): string {
  return line
    .replace(WIKILINK_PATTERN, (_match, inner: string) => {
      const parsed = parseWikilinkInner(inner);
      return parsed.alias ?? parsed.target;
    })
    .replace(/^\s*(?:(?:[-*+]|\d+\.|>|#{1,6})\s+)*(?:\[[ xX]\]\s+)?/, "")
    .trim();
}

function protectCodeRegions(source: string): { text: string; slots: string[] } {
  const slots: string[] = [];
  const text = source.replace(CODE_REGION_PATTERN, (match) => {
    const token = `\u0000BL_SLOT_${slots.length}\u0000`;
    slots.push(match);
    return token;
  });
  return { text, slots };
}

function restoreCodeRegions(text: string, slots: string[]): string {
  return text.replace(/\u0000BL_SLOT_(\d+)\u0000/g, (_match, index: string) => {
    return slots[Number.parseInt(index, 10)] ?? "";
  });
}

function stripExtension(name: string): string {
  return name.replace(/\.(md|markdown|mdx|txt)$/i, "");
}

export function findBacklinksForFile(
  targetPath: string,
  sources: Record<string, string>,
  workspaceFiles: string[],
): BacklinkEntry[] {
  const entries: BacklinkEntry[] = [];
  const targetStem = stripExtension(basename(targetPath)).toLowerCase();

  for (const [path, source] of Object.entries(sources)) {
    if (path === targetPath) {
      continue;
    }

    const { text, slots } = protectCodeRegions(source);
    let matchedAt: number | null = null;

    for (const match of text.matchAll(WIKILINK_PATTERN)) {
      const inner = match[1];
      if (!inner) {
        continue;
      }

      const parsed = parseWikilinkInner(inner);
      const resolved = resolveWikilinkPath(parsed.target, workspaceFiles, path);
      if (resolved === targetPath) {
        matchedAt = match.index;
        break;
      }

      const normalized = stripExtension(parsed.target.trim()).toLowerCase();
      const normalizedBasename = basename(normalized);
      if (normalizedBasename === targetStem || normalized === targetStem) {
        matchedAt = match.index;
        break;
      }
    }

    if (matchedAt !== null) {
      const line = plainLine(restoreCodeRegions(lineAt(text, matchedAt), slots));
      entries.push({ path, label: basename(path), line });
    }
  }

  return entries.sort((left, right) => left.label.localeCompare(right.label));
}
