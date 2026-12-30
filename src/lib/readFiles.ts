import type { FileTreeNode } from "../types/files";

export const READ_FILES_KEY = "open-mdhaus-read-files";
const MAX_FOLDERS = 20;

/** What has been read in a folder. Times are milliseconds since 1970, as in `FileTreeNode.modified`. */
export interface ReadFiles {
  /** Everything that was changed before this counts as read. */
  since: number;
  /** When a file was last read, for those read after `since`. */
  read: Record<string, number>;
}

function loadAll(): Record<string, ReadFiles> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(READ_FILES_KEY) ?? "{}");
    return stored && typeof stored === "object" ? (stored as Record<string, ReadFiles>) : {};
  } catch {
    return {};
  }
}

/** Null for a folder that has not been opened before. */
export function loadReadFiles(root: string): ReadFiles | null {
  const stored = loadAll()[root];
  return typeof stored?.since === "number" && stored.read ? stored : null;
}

export function saveReadFiles(root: string, files: ReadFiles) {
  const { [root]: _, ...others } = loadAll();
  // The folder used last is first, so the oldest is the one that is forgotten.
  const kept = Object.entries({ [root]: files, ...others }).slice(0, MAX_FOLDERS);
  try {
    localStorage.setItem(READ_FILES_KEY, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // Without room to store it, the files are only remembered until mdHaus closes.
  }
}

/** When each file was changed on disk. */
export function modifiedTimes(nodes: readonly FileTreeNode[]): Record<string, number> {
  const times: Record<string, number> = {};
  const visit = (node: FileTreeNode) => {
    if (node.modified !== undefined) {
      times[node.path] = node.modified;
    }
    node.children.forEach(visit);
  };
  nodes.forEach(visit);
  return times;
}

/** The files that were changed after they were last read. */
export function unreadFiles(modified: Readonly<Record<string, number>>, files: ReadFiles): string[] {
  return Object.keys(modified).filter((path) => modified[path]! > Math.max(files.since, files.read[path] ?? 0));
}
