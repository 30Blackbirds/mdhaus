import { emit } from "@tauri-apps/api/event";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { createApp, defineComponent, h, type App } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import fixture from "../commands/fixtures/files.da.seed-42.json";
import { installI18n } from "../i18n";
import type { FileTreeNode } from "../types/files";
import { useWorkspace } from "./useWorkspace";

const ROOT = "/work";
const [first, second, third] = fixture.map((path) => `${ROOT}/${path.replace(/\//g, "-")}`) as [
  string,
  string,
  string,
];

let app: App;
let disk: Record<string, string>;
/** When a file was changed. The others are old. */
let modified: Record<string, number>;
let picked: string;
let changedInGit: string[];
let gitInfo: { branch: string } | null;
let failing: Set<string>;
const notify = vi.fn();

function tree(root: string): FileTreeNode[] {
  return Object.keys(disk)
    .filter((path) => path.startsWith(`${root}/`))
    .map((path) => ({ name: path.split("/").pop()!, path, kind: "file", children: [], modified: modified[path] ?? 0 }));
}

function handle(command: string, args: Record<string, string>): unknown {
  if (failing.has(command)) {
    throw new Error("no connection");
  }
  switch (command) {
    case "plugin:dialog|open":
      return picked;
    case "list_markdown_tree":
      return tree(args.root!);
    case "read_markdown_file":
      if (!(args.path! in disk)) {
        throw new Error("No such file or directory");
      }
      return { path: args.path, content: disk[args.path!] };
    case "write_markdown_file":
      disk[args.path!] = args.content!;
      return { path: args.path, content: args.content };
    case "rename_markdown_path":
      disk[args.to!] = disk[args.from!]!;
      delete disk[args.from!];
      return args.to;
    case "delete_markdown_path":
      delete disk[args.path!];
      return null;
    case "read_workspace_git_info":
      return gitInfo;
    case "read_workspace_git_changed_paths":
      return changedInGit;
    case "read_workspace_git_contributors":
      return [];
    default:
      return null;
  }
}

function setup() {
  let workspace!: ReturnType<typeof useWorkspace>;
  app = createApp(
    defineComponent(() => {
      workspace = useWorkspace({ notify });
      return () => h("div");
    }),
  );
  installI18n(app);
  app.mount(document.createElement("div"));
  return workspace;
}

beforeEach(() => {
  localStorage.clear();
  notify.mockReset();
  failing = new Set();
  picked = ROOT;
  gitInfo = { branch: "main" };
  changedInGit = [first];
  modified = {};
  disk = { [first]: "first", [second]: "second", [third]: "third", "/other/a.md": "other" };
  mockIPC((command, args) => handle(command, args as Record<string, string>), {
    shouldMockEvents: true,
  });
});

afterEach(() => {
  app.unmount();
  clearMocks();
});

describe("useWorkspace", () => {
  it("starts without a document and ignores text until one is open", () => {
    const workspace = setup();
    workspace.setContent("typed");
    expect(workspace.filePath.value).toBeNull();
    expect(workspace.content.value).toBe("");
    expect(workspace.dirty.value).toBe(false);
  });

  it("keeps files with unsaved text open when the folder is closed", async () => {
    const workspace = setup();
    await workspace.openFolder();
    await workspace.openFileFromTree(first);
    workspace.setContent("edited");
    await workspace.openFileFromTree(second);

    await workspace.closeFolder();
    expect(workspace.workspaceRoot.value).toBeNull();
    expect(workspace.fileTree.value).toEqual([]);
    expect(workspace.openTabs.value).toEqual([first]);
    expect(workspace.filePath.value).toBeNull();

    await workspace.openFileFromTree(first);
    expect(workspace.content.value).toBe("edited");
    expect(workspace.dirty.value).toBe(true);
  });

  it("closes the old folder's files when another folder is opened", async () => {
    const workspace = setup();
    await workspace.openFolder();
    await workspace.openFileFromTree(first);
    picked = "/other";
    await workspace.openFolder();
    expect(workspace.openTabs.value).toEqual([]);
    expect(workspace.filePath.value).toBeNull();
    expect(Object.keys(workspace.getCachedContents())).not.toContain(first);
  });

  it("does not replace unsaved text when the same file is opened from the dialog", async () => {
    const workspace = setup();
    await workspace.openFolder();
    await workspace.openFileFromTree(first);
    workspace.setContent("edited");
    await workspace.openFileFromTree(second);

    picked = first;
    await workspace.openFile();
    expect(workspace.content.value).toBe("edited");
    expect(workspace.dirty.value).toBe(true);
  });

  it("moves the tab along when a file is renamed", async () => {
    const workspace = setup();
    await workspace.openFolder();
    await workspace.openFileFromTree(first);
    expect(await workspace.renameFile(first, "moved.md")).toBe(true);
    expect(workspace.openTabs.value).toEqual([`${ROOT}/moved.md`]);
    expect(workspace.filePath.value).toBe(`${ROOT}/moved.md`);
    expect(workspace.diskContentByPath.value[`${ROOT}/moved.md`]).toBe("first");
  });

  describe("unread files", () => {
    const minute = 60_000;
    const unread = (workspace: ReturnType<typeof useWorkspace>) => [...workspace.unread.value].sort();
    const changeOnDisk = (path: string, content: string) => {
      disk[path] = content;
      return emit("workspace-file-changed", { path, content });
    };

    it("counts everything as read the first time a folder is opened", async () => {
      modified = { [first]: Date.now() - 1 };
      const workspace = setup();
      await workspace.openFolder();
      expect(unread(workspace)).toEqual([]);
    });

    it("marks what changed while mdHaus was closed, until the file is opened", async () => {
      await setup().openFolder();
      app.unmount();
      modified = { [first]: Date.now() + minute, [second]: Date.now() + minute };

      let workspace = setup();
      await workspace.openFolder();
      expect(unread(workspace)).toEqual([first, second].sort());
      await workspace.openFileFromTree(first);
      expect(unread(workspace)).toEqual([second]);

      app.unmount();
      workspace = setup();
      await workspace.openFolder();
      expect(unread(workspace)).toEqual([second]);
      workspace.markAllRead();
      expect(unread(workspace)).toEqual([]);
    });

    it("marks a file that another app changes, but not the open one or one saved here", async () => {
      const workspace = setup();
      await workspace.openFolder();
      await workspace.openFileFromTree(first);
      vi.useFakeTimers({ now: Date.now() + minute, toFake: ["Date"] });
      try {
        await changeOnDisk(first, "changed while open");
        await changeOnDisk(third, "changed by another app");
        expect(unread(workspace)).toEqual([third]);

        workspace.setContent("mine");
        await workspace.saveFile();
        await workspace.openFileFromTree(second);
        await changeOnDisk(first, "mine");
        expect(unread(workspace)).toEqual([third]);
      } finally {
        vi.useRealTimers();
      }
    });

    it("keeps a moved file as read", async () => {
      await setup().openFolder();
      app.unmount();
      const time = Date.now() + minute;
      modified = { [first]: time, [`${ROOT}/moved.md`]: time };
      const workspace = setup();
      await workspace.openFolder();
      await workspace.openFileFromTree(first);
      await workspace.openFileFromTree(second);
      await workspace.renameFile(first, "moved.md");
      expect(unread(workspace)).toEqual([]);
    });
  });

  it("reports a rejected name so the dialog can stay open", async () => {
    const workspace = setup();
    await workspace.openFolder();
    expect(await workspace.renameFile(first, "../outside.md")).toBe(false);
    expect(await workspace.createNewFolder("a/b")).toBe(false);
    expect(notify).toHaveBeenCalledWith("error", expect.any(String), undefined);
  });

  it("forgets a deleted file and goes to the next tab", async () => {
    const workspace = setup();
    await workspace.openFolder();
    await workspace.openFileFromTree(second);
    await workspace.openFileFromTree(first);
    workspace.setContent("edited");

    await workspace.deleteFile(first);
    expect(workspace.filePath.value).toBe(second);
    expect(workspace.isDirtyPath(first)).toBe(false);
    expect(workspace.openTabs.value).toEqual([second]);
  });

  it("starts a new undo history for a new file", async () => {
    const workspace = setup();
    await workspace.openFolder();
    await workspace.openFileFromTree(first);
    const before = workspace.documentId.value;
    await workspace.createNewFile("blank");
    expect(workspace.documentId.value).toBeGreaterThan(before);
  });

  it("offers to try a failed push again", async () => {
    const workspace = setup();
    await workspace.openFolder();
    failing.add("git_push_workspace");
    await workspace.pushWorkspace();
    const [kind, , action] = notify.mock.lastCall!;
    expect(kind).toBe("error");

    failing.clear();
    await action.run();
    expect(notify.mock.lastCall![0]).toBe("success");
  });

  it("counts no Git changes in a folder that Git cannot be used for", async () => {
    const workspace = setup();
    gitInfo = null;
    await workspace.openFolder();
    await workspace.openFileFromTree(first);
    workspace.setContent("edited");
    await workspace.saveFile();
    expect(workspace.workspaceGitChangedPaths.value).toEqual({});
  });

  it("follows a file from unsaved to committed", async () => {
    const workspace = setup();
    await workspace.openFolder();
    expect(workspace.saveStateFor(first)).toBe("uncommitted");
    expect(workspace.saveStateFor(second)).toBe("committed");
    expect(workspace.saveStateFor("/other/a.md")).toBe("saved");

    await workspace.openFileFromTree(second);
    workspace.setContent("edited");
    expect(workspace.saveStateFor(second)).toBe("unsaved");
    changedInGit = [first, second];
    await workspace.saveFile();
    expect(workspace.saveStateFor(second)).toBe("uncommitted");

    changedInGit = [];
    window.dispatchEvent(new Event("focus"));
    await vi.waitFor(() => expect(workspace.saveStateFor(second)).toBe("committed"));
  });

  it("calls no file committed when Git cannot be read", async () => {
    const workspace = setup();
    failing.add("read_workspace_git_changed_paths");
    await workspace.openFolder();
    expect(workspace.saveStateFor(second)).toBe("saved");
  });

  it.each([
    ["workspace-file-changed", { path: second, content: "edited elsewhere" }],
    ["workspace-tree-changed", { root: ROOT }],
  ])("reads the Git changes again after %s", async (event, payload) => {
    const workspace = setup();
    await workspace.openFolder();
    changedInGit = [first, second];
    await emit(event, payload);
    await vi.waitFor(() =>
      expect(workspace.workspaceGitChangedPaths.value).toEqual({ [first]: true, [second]: true }),
    );
  });
});
