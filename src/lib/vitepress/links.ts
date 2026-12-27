import { dirname } from "../paths";

export interface DocumentLink {
  path: string;
  heading: string | null;
}

function normalize(path: string): string {
  const parts: string[] = [];
  for (const part of path.split("/")) {
    if (part === "..") {
      parts.pop();
    } else if (part !== "" && part !== ".") {
      parts.push(part);
    }
  }
  return `/${parts.join("/")}`;
}

/** Joins a folder and a path below or beside it. */
export function joinFolder(folder: string, path: string): string {
  return normalize(`${folder}/${path}`);
}

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

export function isExternalLink(href: string): boolean {
  return /^(?:[a-z][\w+.-]*:|\/\/)/i.test(href);
}

/**
 * The file a link in a document points to, or null when there is no such file.
 * `root` is where a link that starts with "/" begins. The ending may be left out, as on a website.
 */
export function resolveDocumentLink(
  href: string,
  { root, currentFile, files }: { root: string | null; currentFile: string | null; files: readonly string[] },
): DocumentLink | null {
  const [, target = "", hash] = /^([^?#]*)(?:\?[^#]*)?(?:#(.*))?$/.exec(href) ?? [];
  const folder = target.startsWith("/") ? root : currentFile && dirname(currentFile);
  if (isExternalLink(href) || target === "" || folder === null) {
    return null;
  }

  const path = joinFolder(folder, decode(target));
  const page = path.replace(/\.html$/, "");
  const candidates = target.endsWith("/")
    ? [`${path}/index.md`]
    : [path, `${page}.md`, `${page}/index.md`, `${page}.markdown`, `${page}.mdx`];
  const found = candidates.find((candidate) => files.includes(candidate));
  return found ? { path: found, heading: hash ? decode(hash) : null } : null;
}
