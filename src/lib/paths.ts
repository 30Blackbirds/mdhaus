export function basename(filePath: string): string {
  const parts = filePath.split("/");
  return parts[parts.length - 1] ?? filePath;
}

export function dirname(filePath: string): string {
  const lastSlash = filePath.lastIndexOf("/");
  return lastSlash === -1 ? "" : filePath.slice(0, lastSlash);
}

/** Path below `root`, or the full path when the file is not inside `root`. */
export function relativePath(filePath: string, root: string | null): string {
  if (!root) {
    return filePath;
  }
  const prefix = root.endsWith("/") ? root : `${root}/`;
  return filePath.startsWith(prefix) ? filePath.slice(prefix.length) : filePath;
}

export function isInside(filePath: string, root: string | null): boolean {
  return root !== null && relativePath(filePath, root) !== filePath;
}

/** Folder shown next to a file name: relative to the workspace, "" at its root. */
export function displayFolder(filePath: string, root: string | null): string {
  if (isInside(filePath, root)) {
    return dirname(relativePath(filePath, root));
  }
  return basename(dirname(filePath));
}
