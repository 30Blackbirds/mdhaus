import { describe, expect, it } from "vitest";

import type { FileTreeNode } from "../types/files";
import { buildTreeRows } from "./fileTree";

const file = (path: string): FileTreeNode => ({
  name: path.split("/").pop()!,
  path,
  kind: "file",
  children: [],
});
const dir = (path: string, children: FileTreeNode[]): FileTreeNode => ({
  ...file(path),
  kind: "dir",
  children,
});

const tree = [dir("/a", [dir("/a/b", [dir("/a/b/c", [file("/a/b/c/deep.md")])]), file("/a/x.md")])];
const names = (toggled = {}) => buildTreeRows(tree, toggled).map((row) => row.node.name);

describe("buildTreeRows", () => {
  it("opens the first two levels and counts the files below a folder", () => {
    expect(names()).toEqual(["a", "b", "c", "x.md"]);
    expect(buildTreeRows(tree, {})[0]).toMatchObject({ depth: 0, expanded: true, fileCount: 2 });
  });

  it("follows what the user opened and closed", () => {
    expect(names({ "/a/b/c": true })).toEqual(["a", "b", "c", "deep.md", "x.md"]);
    expect(names({ "/a": false })).toEqual(["a"]);
  });
});
