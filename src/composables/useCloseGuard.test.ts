import { emit } from "@tauri-apps/api/event";
import { clearMocks, mockIPC, mockWindows } from "@tauri-apps/api/mocks";
import { createApp, defineComponent, h, nextTick, type App } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UnsavedChangesModal from "../components/UnsavedChangesModal.vue";
import fixture from "../commands/fixtures/files.da.seed-42.json";
import { createI18n, installI18n } from "../i18n";
import { useCloseGuard } from "./useCloseGuard";
import { useWorkspace } from "./useWorkspace";

const [FIRST, SECOND] = fixture.map((path) => `/songs/${path.split("/").pop()!}`) as [string, string];

let app: App;
let workspace: ReturnType<typeof useWorkspace>;
let disk: Record<string, string>;
let failing: string | null;
let savedAs: string | null;
let backupError: string | undefined;
const calls = vi.fn();

function handle(command: string, args: Record<string, string>): unknown {
  switch (command) {
    case "read_markdown_file":
      return { path: args.path, content: disk[args.path!] };
    case "write_markdown_file":
      if (args.path === failing) {
        throw new Error("disk full");
      }
      disk[args.path!] = args.content!;
      return { path: args.path, content: args.content, backupError };
    case "plugin:dialog|save":
      return savedAs;
    case "plugin:dialog|open":
      return "/songs";
    case "list_markdown_tree":
      return [];
    case "read_workspace_git_info":
      return { branch: "main" };
    case "git_commit_workspace":
      calls(command);
      return { summary: "done" };
    case "set_unsaved_changes":
    case "close_window":
      calls(command, ...Object.values(args));
      return null;
    default:
      return null;
  }
}

const dialog = () => document.querySelector<HTMLElement>("[role=dialog], [role=alertdialog]");
const closed = () => calls.mock.calls.some(([command]) => command === "close_window");
const button = (text: string) =>
  [...dialog()!.querySelectorAll("button")].find((entry) => entry.textContent!.trim() === text)!;

async function askToClose() {
  await emit("confirm-close");
  await nextTick();
}

async function editBothFiles() {
  await workspace.openFileFromTree(FIRST);
  workspace.setContent("first, changed");
  await workspace.openFileFromTree(SECOND);
  workspace.setContent("second, changed");
}

beforeEach(async () => {
  localStorage.clear();
  calls.mockReset();
  disk = { [FIRST]: "first", [SECOND]: "second" };
  failing = null;
  savedAs = null;
  backupError = undefined;
  mockWindows("main");
  mockIPC((command, args) => handle(command, args as Record<string, string>), {
    shouldMockEvents: true,
  });
  createI18n().setLocale("en");
  document.body.innerHTML = '<div id="app"></div>';
  app = createApp(
    defineComponent(() => {
      workspace = useWorkspace();
      const guard = useCloseGuard(workspace);
      return () =>
        h(UnsavedChangesModal, {
          open: guard.asking.value,
          files: workspace.unsavedFiles.value,
          saving: guard.saving.value,
          onCancel: guard.cancel,
          onDiscard: guard.discard,
          onSave: guard.saveAndClose,
        });
    }),
  );
  installI18n(app);
  app.mount("#app");
  await new Promise((resolve) => setTimeout(resolve));
});

afterEach(() => {
  app.unmount();
  clearMocks();
});

describe("closing with unsaved changes", () => {
  it("tells the window when something would be lost, and when it no longer would", async () => {
    await workspace.openFileFromTree(FIRST);
    expect(calls.mock.calls).toEqual([["set_unsaved_changes", false]]);
    workspace.setContent("changed");
    expect(calls).toHaveBeenLastCalledWith("set_unsaved_changes", true);
    await workspace.openFileFromTree(SECOND);
    expect(calls).toHaveBeenLastCalledWith("set_unsaved_changes", true);
    await workspace.openFileFromTree(FIRST);
    await workspace.saveFile();
    expect(calls).toHaveBeenLastCalledWith("set_unsaved_changes", false);
  });

  it("names every file, also those that are not on screen", async () => {
    await editBothFiles();
    await askToClose();
    expect(dialog()!.textContent).toContain(FIRST.split("/").pop());
    expect(dialog()!.textContent).toContain(SECOND.split("/").pop());
  });

  it("stays open on Cancel", async () => {
    await editBothFiles();
    await askToClose();
    button("Cancel").click();
    await vi.waitUntil(() => !dialog());
    expect(closed()).toBe(false);
    expect(disk).toEqual({ [FIRST]: "first", [SECOND]: "second" });
  });

  it("closes without saving when asked to", async () => {
    await editBothFiles();
    await askToClose();
    button("Close without saving").click();
    await vi.waitUntil(closed);
    expect(disk).toEqual({ [FIRST]: "first", [SECOND]: "second" });
  });

  it("saves every file before it closes", async () => {
    await editBothFiles();
    await askToClose();
    button("Save and close").click();
    await vi.waitUntil(closed);
    expect(disk).toEqual({ [FIRST]: "first, changed", [SECOND]: "second, changed" });
  });

  it("does not close when a file could not be saved", async () => {
    await editBothFiles();
    failing = FIRST;
    await askToClose();
    button("Save and close").click();
    await vi.waitUntil(() => !dialog());
    expect(closed()).toBe(false);
    expect(workspace.status.value).toContain("disk full");
    expect(workspace.unsavedFiles.value).toEqual([FIRST.split("/").pop()]);
    expect(disk[SECOND]).toBe("second, changed");
  });

  it("asks where to save text without a file, and stays open if that is cancelled", async () => {
    workspace.setContent("a new song");
    await askToClose();
    button("Save and close").click();
    await vi.waitUntil(() => !dialog());
    expect(closed()).toBe(false);
    expect(workspace.content.value).toBe("a new song");

    savedAs = "/songs/new.md";
    await askToClose();
    button("Save and close").click();
    await vi.waitUntil(closed);
    expect(disk["/songs/new.md"]).toBe("a new song");
  });

  it("says so when the backup failed", async () => {
    await workspace.openFileFromTree(FIRST);
    workspace.setContent("changed");
    backupError = "no space";
    await workspace.saveFile();
    expect(workspace.status.value).toContain("no space");
    expect(workspace.dirty.value).toBe(false);
  });

  it("does not commit a file that could not be saved", async () => {
    await workspace.openFolder();
    await workspace.openFileFromTree(FIRST);
    workspace.setContent("changed");
    failing = FIRST;
    expect(await workspace.commitWorkspace("docs: songs", [FIRST.replace("/songs/", "")])).toBe(false);
    expect(calls.mock.calls.flat()).not.toContain("git_commit_workspace");

    failing = null;
    expect(await workspace.commitWorkspace("docs: songs", [FIRST.replace("/songs/", "")])).toBe(true);
    expect(disk[FIRST]).toBe("changed");
  });
});
