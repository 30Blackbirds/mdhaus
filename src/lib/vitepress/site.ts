import type { FileTreeNode } from "../../types/files";
import { flattenMarkdownFiles } from "../fileTree";
import { basename, isInside, relativePath } from "../paths";
import { isExternalLink, joinFolder, resolveDocumentLink } from "./links";
import type { SidebarEntry, VitePressConfig } from "./readConfig";

export const SITE_FOLDER = ".vitepress";

export interface DocsSite {
  /** The folder with the `.vitepress` folder. */
  folder: string;
  /** The folder with the pages; links that start with "/" begin here. */
  root: string;
  name: string;
  math: boolean;
  /** The pages in the order of the sidebar, or null when there is no sidebar to show. */
  pages: FileTreeNode[] | null;
  sidebarUnreadable: boolean;
}

/** Folders that hold a `.vitepress` folder, nearest to the workspace first. */
export function findSiteFolders(tree: readonly FileTreeNode[]): string[] {
  const found: string[] = [];
  let level = [...tree];
  while (level.length > 0) {
    const folders = level.filter((node) => node.kind === "dir");
    for (const node of folders) {
      if (node.name === SITE_FOLDER) {
        found.push(node.path.slice(0, -SITE_FOLDER.length - 1));
      }
    }
    level = folders.filter((node) => node.name !== SITE_FOLDER).flatMap((node) => node.children);
  }
  return found;
}

export function buildDocsSite(
  folder: string,
  config: VitePressConfig,
  files: readonly string[],
  labels: { notInSidebar: string },
): DocsSite {
  const root = joinFolder(folder, config.srcDir);
  const site = { folder, root, name: basename(folder), math: config.math };
  const { sidebar } = config;
  if (sidebar === null || sidebar === "unreadable") {
    return { ...site, pages: null, sidebarUnreadable: sidebar === "unreadable" };
  }

  // Groups have no path of their own, so they get an id that cannot be a file.
  const group = (id: string, name: string, children: FileTreeNode[], closed: boolean): FileTreeNode => ({
    name,
    path: id,
    kind: "dir",
    children,
    closed,
  });
  const toNodes = (entries: SidebarEntry[], id: string): FileTreeNode[] =>
    entries.flatMap((entry, index) => {
      const link = entry.link !== null && !isExternalLink(entry.link) ? entry.link : null;
      const target = link && resolveDocumentLink(link.replace(/^(?!\/)/, "/"), { root, currentFile: null, files });
      const page: FileTreeNode[] = link
        ? [{ name: entry.text, path: target ? target.path : link, kind: "file", children: [], missing: !target }]
        : [];
      if (entry.items.length === 0) {
        return page;
      }
      const childId = `${id}/${index}`;
      return [group(childId, entry.text, [...page, ...toNodes(entry.items, childId)], entry.collapsed)];
    });

  const pages =
    sidebar.length === 1
      ? toNodes(sidebar[0]!.entries, "sidebar:")
      : sidebar.map(({ path, entries }) =>
          group(
            `sidebar:${path}`,
            path.replace(/^\/|\/$/g, "") || site.name,
            toNodes(entries, `sidebar:${path}`),
            true,
          ),
        );

  const listed = new Set(flattenMarkdownFiles(pages));
  const others = files
    .filter((path) => isInside(path, root) && !listed.has(path) && !path.includes(`/${SITE_FOLDER}/`))
    .map((path): FileTreeNode => ({ name: relativePath(path, root), path, kind: "file", children: [] }));
  if (others.length > 0) {
    pages.push(group("sidebar:other", labels.notInSidebar, others, true));
  }
  return { ...site, pages, sidebarUnreadable: false };
}
