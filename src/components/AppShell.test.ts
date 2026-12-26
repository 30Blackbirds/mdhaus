import { emit } from "@tauri-apps/api/event";
import { clearMocks, mockIPC, mockWindows } from "@tauri-apps/api/mocks";
import { GT_ICON_REGISTRY_KEY, GrundtoneThemeProvider } from "@grundtone/vue";
import { pixelIconRegistry } from "@grundtone/icons";
import { EditorView } from "@codemirror/view";
import { createApp, h, type App } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fixture from "../commands/fixtures/files.da.seed-42.json";
import { installI18n } from "../i18n";
import AppShell from "./AppShell.vue";

const ROOT = "/songs";
const NAMES = [fixture[0]!, fixture[1]!].map((path) => path.split("/").pop()!);
const [FIRST, SECOND] = NAMES as [string, string];

let app: App;
let disk: Record<string, string>;
let closed: boolean;
let opened: string[];
let approve: (result: unknown) => void;
let calls: string[];

function handle(command: string, args: Record<string, string>): unknown {
  calls.push(command);
  switch (command) {
    case "plugin:dialog|open":
      return ROOT;
    case "list_markdown_tree":
      return Object.keys(disk).map((path) => ({
        name: path.split("/").pop()!,
        path,
        kind: "file",
        children: [],
      }));
    case "read_markdown_file":
      return { path: args.path, content: disk[args.path!] };
    case "delete_markdown_path":
      delete disk[args.path!];
      return null;
    case "close_window":
      closed = true;
      return null;
    case "plugin:opener|open_url":
      opened.push(args.url!);
      return null;
    case "github_start_login":
      return "WDJB-MJHT";
    case "github_wait_for_login":
      return new Promise((resolve) => (approve = resolve));
    case "github_account":
      return { login: "ronjariff", repositoryCount: 4 };
    case "read_workspace_git_changed_paths":
    case "read_workspace_git_contributors":
      return [];
    default:
      return null;
  }
}

const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const byText = (selector: string, text: string) =>
  all(selector).find((element) => element.textContent!.trim().startsWith(text));

async function click(selector: string, text: string) {
  const element = await vi.waitUntil(() => byText(selector, text));
  element.click();
}

function press(key: string, modifiers: KeyboardEventInit = {}) {
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...modifiers }),
  );
}

async function openFirstFile() {
  await click("main button, .shell button", "Open folder");
  await click(".files__file .mh-row", FIRST);
  await vi.waitUntil(() => document.querySelector(".cm-content")?.textContent?.includes("Verse"));
}

const dialog = () => document.querySelector<HTMLElement>("[role=dialog], [role=alertdialog]");
const topBar = () => document.querySelector(".top-bar");
const documentBar = () => document.querySelector(".document-bar");
const pressedView = () => document.querySelector(".document-bar [aria-pressed=true]")?.textContent?.trim();

beforeEach(() => {
  localStorage.clear();
  closed = false;
  opened = [];
  calls = [];
  localStorage.setItem("open-mdhaus-locale", "en");
  disk = Object.fromEntries(NAMES.map((name) => [`${ROOT}/${name}`, `# ${name}\n\nVerse\n`]));
  mockWindows("main");
  mockIPC((command, args) => handle(command, args as Record<string, string>), {
    shouldMockEvents: true,
  });
  Object.defineProperty(navigator, "platform", { value: "MacIntel", configurable: true });
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  document.body.innerHTML = '<div id="app"></div>';
  app = createApp({ render: () => h(GrundtoneThemeProvider, { mode: "light" }, () => h(AppShell)) });
  app.provide(GT_ICON_REGISTRY_KEY, pixelIconRegistry);
  installI18n(app);
  app.mount("#app");
});

afterEach(() => {
  app.unmount();
  clearMocks();
  vi.unstubAllGlobals();
});

describe("AppShell", () => {
  it("starts with an invitation and shows the files of the folder that is opened", async () => {
    expect(document.body.textContent).toContain("Welcome to mdHaus");
    await openFirstFile();
    expect(all(".files__file").map((row) => row.textContent)).toHaveLength(2);
    expect(documentBar()!.textContent).toContain(FIRST);
  });

  it("asks before it deletes, and names the file of the menu, not the open one", async () => {
    await openFirstFile();
    const row = byText(".files__file", SECOND)!;
    row.querySelector<HTMLElement>(".gt-overflow-menu__trigger")!.click();
    await click(".gt-overflow-menu__link", "Delete");
    await vi.waitUntil(dialog);
    expect(dialog()!.textContent).toContain(SECOND);
    expect(Object.keys(disk)).toHaveLength(2);
    expect(dialog()!.querySelector("[aria-label=Close]")).not.toBeNull();

    await click("[role=dialog] button, [role=alertdialog] button", "Delete");
    await vi.waitUntil(() => all(".files__file").length === 1);
    expect(Object.keys(disk)).toEqual([`${ROOT}/${FIRST}`]);
  });

  it("does not run shortcuts behind a dialog", async () => {
    await openFirstFile();
    press(",", { metaKey: true });
    await vi.waitUntil(dialog);
    press("Enter", { metaKey: true, shiftKey: true });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(topBar()).not.toBeNull();
  });

  it("leaves focus mode with Escape and keeps the layout", async () => {
    await openFirstFile();
    press("Enter", { metaKey: true, shiftKey: true });
    await vi.waitUntil(() => topBar() === null);
    press("Escape");
    await vi.waitUntil(() => topBar() !== null);
    expect(pressedView()).toBe("Split");
  });

  it("hides a window with its close box, and closes the file with the last one", async () => {
    await openFirstFile();
    const closeBox = (label: string) => document.querySelector<HTMLElement>(`.mh-window [aria-label="${label}"]`);
    closeBox("Hide the editor")!.click();
    await vi.waitUntil(() => pressedView() === "Preview");
    byText(".document-bar button", "Split")!.click();
    await vi.waitUntil(() => pressedView() === "Split");
    closeBox("Hide the preview")!.click();
    await vi.waitUntil(() => pressedView() === "Editor");
    closeBox(`Close tab ${FIRST}`)!.click();
    await vi.waitUntil(() => all(".document-bar__tab").length === 0);
  });

  it("shows the same save lamp in the tab, the tree and the status bar", async () => {
    await openFirstFile();
    const lamps = () =>
      [".document-bar__tab", ".files__file", ".status-bar"].map((place) =>
        document.querySelector(`${place} .mh-lamp`)!.textContent!.trim(),
      );
    expect(lamps()).toEqual(["Saved", "Saved", "Saved"]);
    expect(all(".files__legend li").map((row) => row.textContent!.trim())).toEqual(["Saved", "Unsaved"]);
    const editor = EditorView.findFromDOM(document.querySelector<HTMLElement>(".cm-editor")!)!;
    editor.dispatch({ changes: { from: 0, insert: "New " }, userEvent: "input.type" });
    await vi.waitUntil(() => lamps().every((lamp) => lamp === "Unsaved"));
  });

  it("opens and closes the document panel from its icons", async () => {
    await openFirstFile();
    const icon = (name: string) => document.querySelector<HTMLElement>(`.document-panel nav [aria-label="${name}"]`)!;
    const heading = () => document.querySelector(".document-panel h2")?.textContent;
    if (heading() === undefined) {
      icon("Outline").click();
    }
    await vi.waitUntil(() => heading() === "Outline");
    icon("Links").click();
    await vi.waitUntil(() => heading() === "Links");
    icon("Links").click();
    await vi.waitUntil(() => heading() === undefined);
  });

  it("asks before it closes with unsaved changes, also while another dialog is open", async () => {
    await openFirstFile();
    const editor = EditorView.findFromDOM(document.querySelector<HTMLElement>(".cm-editor")!)!;
    editor.dispatch({ changes: { from: 0, insert: "New line " }, userEvent: "input.type" });
    press(",", { metaKey: true });
    await vi.waitUntil(dialog);

    await emit("confirm-close");
    const save = await vi.waitUntil(() => byText("[role=dialog] button", "Save and close"));
    const question = save.closest("[role=dialog]")!;
    expect(question.textContent).toContain(FIRST);
    await vi.waitUntil(() => question.contains(document.activeElement));

    await click("[role=dialog] button", "Close without saving");
    await vi.waitUntil(() => closed);
  });

  describe("connecting GitHub", () => {
    const writeText = vi.fn();
    const text = () => dialog()?.textContent ?? "";

    beforeEach(async () => {
      writeText.mockReset();
      Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
      press(",", { metaKey: true });
      await click("[role=dialog] button", "Connect GitHub…");
      await vi.waitUntil(() => text().includes("WDJB-MJHT"));
    });

    it("copies the code, opens GitHub and shows the account when it is approved", async () => {
      expect(text()).toContain("change settings in the repositories you choose");
      await click("[role=dialog] button", "Copy code and open GitHub");
      await vi.waitUntil(() => opened.length === 1);
      expect(writeText).toHaveBeenCalledWith("WDJB-MJHT");
      expect(opened).toEqual(["https://github.com/login/device"]);
      expect(text()).toContain("Waiting for GitHub");

      approve({ status: "connected", login: "ronjariff" });
      await vi.waitUntil(() => text().includes("mdHaus can use 4 repositories"));
      expect(text()).toContain("ronjariff");

      await click("[role=dialog] button", "Disconnect");
      await vi.waitUntil(() => byText("[role=dialog] button", "Connect GitHub…"));
      expect(calls).toContain("github_disconnect");
    });

    it("gets a new code when the first has expired", async () => {
      approve({ status: "expired" });
      await click("[role=dialog] button", "Get a new code");
      await vi.waitUntil(() => text().includes("WDJB-MJHT"));
      expect(calls.filter((call) => call === "github_start_login")).toHaveLength(2);
    });

    it("stops waiting when the dialog is closed", async () => {
      await click("[role=dialog] button", "Cancel");
      await vi.waitUntil(() => byText("[role=dialog] button", "Connect GitHub…"));
      expect(calls).toContain("github_cancel_login");
      expect(calls).not.toContain("github_account");
    });
  });
});
