import { emit } from "@tauri-apps/api/event";
import { BaseDirectory } from "@tauri-apps/api/path";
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
/** Answers that differ from the ones below: a value, or an Error to refuse with. */
let answers: Record<string, unknown>;
let sent: Record<string, Record<string, unknown>[]>;

function handle(command: string, args: Record<string, string>): unknown {
  calls.push(command);
  (sent[command] ??= []).push(args);
  if (command in answers) {
    const answer = answers[command];
    if (answer instanceof Error) {
      throw answer.message;
    }
    return answer;
  }
  switch (command) {
    case "plugin:path|resolve_directory":
      return Number(args.directory) === BaseDirectory.Home
        ? "/Users/ronja"
        : "/Users/ronja/Documents";
    case "github_accounts":
      return [
        { login: "ronjariff", kind: "User" },
        { login: "feedback-nat", kind: "Organization" },
      ];
    case "github_create_repository":
      return { status: "created", repository: "ronjariff/riff-arkivet" };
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

function mount() {
  document.body.innerHTML = '<div id="app"></div>';
  app = createApp({ render: () => h(GrundtoneThemeProvider, { mode: "light" }, () => h(AppShell)) });
  app.provide(GT_ICON_REGISTRY_KEY, pixelIconRegistry);
  installI18n(app);
  app.mount("#app");
}

beforeEach(async () => {
  localStorage.clear();
  closed = false;
  opened = [];
  calls = [];
  answers = {};
  sent = {};
  localStorage.setItem("open-mdhaus-locale", "en");
  localStorage.setItem("open-mdhaus-example-shown", "true");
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
  mount();
  // The start is over, so a test that starts again is not disturbed by it.
  await vi.waitUntil(() => calls.includes("take_opened_files"));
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

  it("opens the example the first time, and only then", async () => {
    app.unmount();
    localStorage.removeItem("open-mdhaus-example-shown");
    const front = "/data/examples/Welcome to mdHaus/1 Start here.md";
    disk = { [front]: "# Start here\n\nVerse\n" };
    answers.prepare_example = "/data/examples/Welcome to mdHaus";
    mount();
    await vi.waitUntil(() => document.querySelector(".cm-content")?.textContent?.includes("Verse"));
    expect(documentBar()!.textContent).toContain("1 Start here.md");
    expect(sent.prepare_example![0]).toMatchObject({ name: "Welcome to mdHaus" });

    app.unmount();
    localStorage.removeItem("open-mdhaus-recent-folders");
    localStorage.removeItem("open-mdhaus-recent-files");
    mount();
    await click(".start button", "Open the example");
    await vi.waitUntil(() => sent.prepare_example!.length === 2);
  });

  it("opens the files that are chosen in Finder, also when they start mdHaus", async () => {
    app.unmount();
    localStorage.removeItem("open-mdhaus-example-shown");
    const [first, second] = Object.keys(disk) as [string, string];
    answers.take_opened_files = [first];
    calls = [];
    mount();
    await vi.waitUntil(() => document.querySelector(".cm-content")?.textContent?.includes("Verse"));
    expect(documentBar()!.textContent).toContain(NAMES[0]);
    expect(calls).not.toContain("prepare_example");

    answers.take_opened_files = [];
    press(",", { metaKey: true });
    await vi.waitUntil(() => dialog());
    answers.take_opened_files = [second];
    await emit("files-opened");
    expect(all(".document-bar__tab")).toHaveLength(1);
    press("Escape");
    await vi.waitUntil(() => all(".document-bar__tab").length === 2);
    expect(document.querySelector(".document-bar [aria-current]")!.textContent).toContain(NAMES[1]);
  });

  it("starts as before for someone who has opened a folder", async () => {
    app.unmount();
    localStorage.removeItem("open-mdhaus-example-shown");
    localStorage.setItem("open-mdhaus-recent-folders", JSON.stringify([ROOT]));
    mount();
    await vi.waitUntil(() => localStorage.getItem("open-mdhaus-example-shown"));
    expect(calls).not.toContain("prepare_example");
    expect(document.body.textContent).toContain("Welcome to mdHaus");
  });

  it("says why the example could not be opened", async () => {
    answers.prepare_example = new Error("disk is full");
    await click(".start button", "Open the example");
    await vi.waitUntil(() => document.body.textContent!.includes("disk is full"));
    expect(document.querySelector(".start")).not.toBeNull();
  });

  it("offers the same with a right-click on a file, and new files beside them", async () => {
    await openFirstFile();
    const items = () => all(".gt-overflow-menu__link").map((item) => item.textContent!.trim());
    const rightClick = (element: Element) =>
      element.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 9, clientY: 9 }));

    byText(".files__file", SECOND)!.querySelector<HTMLElement>(".gt-overflow-menu__trigger")!.click();
    await vi.waitUntil(() => items().length > 0);
    const offered = items();
    press("Escape");
    await vi.waitUntil(() => items().length === 0);

    rightClick(byText(".files__file .mh-row", SECOND)!);
    await vi.waitUntil(() => items().length > 0);
    expect(items()).toEqual(offered);
    expect(document.querySelector("[role=menu]")!.getAttribute("aria-label")).toBe(`More actions for ${SECOND}`);
    expect(all(".mh-row--pressed").map((row) => row.textContent)).toEqual([expect.stringContaining(SECOND)]);
    await click(".gt-overflow-menu__link", "Move or rename");
    await vi.waitUntil(dialog);
    expect(dialog()!.querySelector("input")!.value).toContain(SECOND);
    expect(document.querySelector(".mh-row--pressed")).toBeNull();
    press("Escape");
    await vi.waitUntil(() => dialog() === null);

    rightClick(document.querySelector(".files__context")!);
    await vi.waitUntil(() => items().length === 2);
    expect(items()[0]).toContain("New file");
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

  it("opens the help from the native menu, and shows the topic that is chosen", async () => {
    await emit("menu-instructions");
    await vi.waitUntil(() => document.querySelector(".topics__page .markdown-content li"));
    document.querySelectorAll<HTMLElement>(".topics__list button")[2]!.click();
    await vi.waitUntil(() => document.querySelector(".topics__page")!.textContent!.includes(".gitignore"));
    expect(document.querySelector(".topics__list [aria-current]")!.textContent).toContain(
      document.querySelector(".topics__page h3")!.textContent,
    );
  });

  it("shows what is new in each version, without breaking the lines of the changelog", async () => {
    await emit("menu-news");
    await vi.waitUntil(() => document.querySelector(".topics__page .markdown-content li"));
    expect(document.querySelector(".topics__page h3")!.textContent).toMatch(/^\d+\.\d+\.\d+$/);
    expect(document.querySelector(".topics__page br")).toBeNull();
    expect(document.querySelector(".topics__page .markdown-content")!.getAttribute("lang")).toBe("en");
  });

  it("asks for the AI the first time something is sent, and copies the text for a chat", async () => {
    const writeText = vi.fn();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    answers.installed_ai_apps = ["ollama"];
    await openFirstFile();
    press("l", { metaKey: true, shiftKey: true });
    await vi.waitUntil(() => dialog()?.textContent?.includes("On this Mac") || dialog()?.querySelector("optgroup"));
    expect(writeText).not.toHaveBeenCalled();

    const select = dialog()!.querySelector("select")!;
    await vi.waitUntil(() => select.querySelectorAll("optgroup").length === 2);
    expect(select.querySelector("optgroup option")!.textContent).toContain("Ollama");
    select.value = "ollama";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await click("[role=dialog] button", "Choose");
    await vi.waitUntil(() => writeText.mock.calls.length === 1);
    expect(writeText.mock.calls[0]![0]).toContain(`${FIRST}:\n\n# ${FIRST}`);
    expect(dialog()).toBeNull();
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

  it("shows nothing but the text while reading, and goes back to where it was", async () => {
    await openFirstFile();
    byText(".document-bar button", "Read")!.click();
    await vi.waitUntil(() => topBar() === null);
    for (const part of [".document-bar", ".mh-rail", ".shell__left", ".document-panel", ".status-bar"]) {
      expect(document.querySelector(part), part).toBeNull();
    }
    await vi.waitUntil(() => document.activeElement?.classList.contains("markdown-preview"));
    press("Escape");
    await vi.waitUntil(() => topBar() !== null);
    expect(pressedView()).toBe("Split");
    expect(document.querySelector(".shell__left")).not.toBeNull();
  });

  it("dims everything but the paragraph that is read, and remembers when it is turned off", async () => {
    Element.prototype.scrollBy = vi.fn();
    disk[`${ROOT}/${FIRST}`] = `# ${FIRST}\n\nVerse\n\n- Chorus\n- Bridge\n\nOutro\n`;
    await openFirstFile();
    const parts = () => all(".markdown-preview__article > :not(ul), .markdown-preview__article li");
    const lit = () =>
      parts().filter((part) => !part.classList.contains("is-dimmed")).map((part) => part.textContent!.trim());
    await vi.waitUntil(() => parts().length === 5);
    expect(lit()).toHaveLength(5);

    byText(".document-bar button", "Read")!.click();
    await vi.waitUntil(() => lit().length < 5);
    byText(".markdown-preview li", "Bridge")!.click();
    expect(lit()).toEqual(["Bridge"]);
    press("ArrowUp");
    expect(lit()).toEqual(["Chorus"]);
    press("ArrowUp");
    expect(lit()).toEqual([FIRST, "Verse"]);

    await click(".shell__reading-actions button", "Show it all");
    await vi.waitUntil(() => lit().length === 5);
    await vi.waitUntil(() => document.activeElement?.classList.contains("markdown-preview"));
    expect(JSON.parse(localStorage.getItem("open-mdhaus-preferences")!).readingAid).toBe(false);
    await click(".shell__reading-actions button", "Dim the rest");
    await vi.waitUntil(() => lit().length < 5);
    press("Escape");
    await vi.waitUntil(() => lit().length === 5);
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

  it("shows the changes of a file from Git in the window, and goes back to the document", async () => {
    answers.read_workspace_git_info = { repositoryRoot: ROOT, workspacePath: ROOT, branch: "main", remoteName: "origin" };
    answers.read_workspace_git_changed_paths = Object.keys(disk);
    answers.read_file_git_head_content = "# Before\n\nVerse\n";
    await openFirstFile();
    const windows = () => all(".mh-window").filter((element) => !element.closest("[style*='display: none']"));
    const added = () => document.querySelector(".diff__line--add")?.textContent;

    await click('.mh-rail__button[title="Git"]', "");
    await click(".git__body .mh-row", NAMES[1]!);
    await vi.waitUntil(() => added()?.includes(NAMES[1]!));
    expect(dialog()).toBeNull();
    expect(windows()).toHaveLength(1);
    expect(document.querySelector(".git__body [aria-current]")!.textContent).toContain(NAMES[1]);

    await click(".git__body .mh-row", NAMES[0]!);
    await vi.waitUntil(() => added()?.includes(NAMES[0]!));
    press("Escape");
    await vi.waitUntil(() => windows().length === 2);
    expect(added()).toBeUndefined();
    expect(documentBar()!.textContent).toContain(NAMES[0]);

    await click(".git__body .mh-row", NAMES[0]!);
    await vi.waitUntil(() => windows().length === 1);
    byText(".document-bar button", "Split")!.click();
    await vi.waitUntil(() => windows().length === 2);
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

  describe("creating a docs repository", () => {
    const text = () => dialog()?.textContent ?? "";
    const FOLDER = "/Users/ronja/Documents/riff-arkivet";

    async function connect() {
      await click(".start button", "New docs repository…");
      await vi.waitUntil(() => text().includes("WDJB-MJHT"));
      await click("[role=dialog] button", "Copy code and open GitHub");
      approve({ status: "connected", login: "ronjariff" });
    }

    async function openForm() {
      await connect();
      await vi.waitUntil(() => text().includes("~/Documents/docs"));
      await vi.waitUntil(() => calls.includes("github_accounts"));
      typeName("Riff Arkivet");
      await vi.waitUntil(() => text().includes("~/Documents/riff-arkivet"));
    }

    function typeName(name: string) {
      const input = document.querySelector<HTMLInputElement>("[role=dialog] input")!;
      input.value = name;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }

    const create = () => click("[role=dialog] button", "Create repository");

    beforeEach(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: vi.fn() },
        configurable: true,
      });
      disk[`${FOLDER}/README.md`] = "# Riff Arkivet";
    });

    it("connects first, then creates, fills and sends the repository and opens it", async () => {
      await openForm();
      await create();
      await vi.waitUntil(() => document.body.textContent!.includes("was created on GitHub"));

      expect(sent.github_create_repository).toEqual([
        { organization: null, name: "riff-arkivet", private: true, newFolder: FOLDER },
      ]);
      const [start] = sent.github_start_repository!;
      expect(start).toMatchObject({ repository: "ronjariff/riff-arkivet", folder: FOLDER });
      expect((start!.files as { path: string }[]).map((file) => file.path)).toEqual([
        "README.md",
        "guides/getting-started.md",
      ]);
      expect(sent.git_push_workspace).toEqual([{ workspacePath: FOLDER }]);
      expect(document.querySelector(".cm-content")!.textContent).toBe("# Riff Arkivet");
      expect(dialog()).toBeNull();
    });

    it("says when the name is taken, until another one is typed", async () => {
      answers.github_create_repository = { status: "nameTaken" };
      await openForm();
      await create();
      await vi.waitUntil(() => text().includes("already has a repository called riff-arkivet"));
      expect(document.querySelector("[role=dialog] input[aria-invalid=true]")).not.toBeNull();
      expect(calls).not.toContain("github_start_repository");
      typeName("Riff");
      await vi.waitUntil(() => !text().includes("already has"));
    });

    it("asks for access when the account has not let mdHaus in", async () => {
      answers.github_accounts = [];
      await connect();
      await vi.waitUntil(() => text().includes("mdHaus does not have access to ronjariff"));
      delete answers.github_accounts;
      window.dispatchEvent(new Event("focus"));
      await vi.waitUntil(() => !text().includes("does not have access to ronjariff"));
    });

    it("begins with the organization when only that has let mdHaus in", async () => {
      answers.github_accounts = [{ login: "feedback-nat", kind: "Organization" }];
      await openForm();
      await create();
      await vi.waitUntil(() => calls.includes("github_create_repository"));
      expect(sent.github_create_repository![0]).toMatchObject({ organization: "feedback-nat" });
      expect(text()).not.toContain("does not have access");
    });

    it("goes on where it stopped when the folder could not be made", async () => {
      answers.github_start_repository = new Error("disk full");
      await openForm();
      await create();
      await vi.waitUntil(() => text().includes("disk full"));
      delete answers.github_start_repository;
      await create();
      await vi.waitUntil(() => calls.includes("git_push_workspace"));
      expect(sent.github_create_repository).toHaveLength(1);
      expect(sent.github_start_repository).toHaveLength(2);
    });

    it("opens the folder also when it could not be sent", async () => {
      answers.git_push_workspace = new Error("no network");
      await openForm();
      await create();
      await vi.waitUntil(() => document.body.textContent!.includes("not sent to GitHub: no network"));
      expect(document.querySelector(".cm-content")!.textContent).toBe("# Riff Arkivet");
    });

    it("connects again when the access is gone", async () => {
      await openForm();
      answers.github_accounts = null;
      window.dispatchEvent(new Event("focus"));
      await vi.waitUntil(() => text().includes("WDJB-MJHT"));
      expect(sent.github_start_login).toHaveLength(2);
    });
  });

  describe("opening a repository from GitHub", () => {
    const text = () => dialog()?.textContent ?? "";
    const submit = () => document.querySelector<HTMLButtonElement>("[role=dialog] [type=submit]")!;
    const pick = (name: string) => click("[role=dialog] label", name);

    beforeEach(async () => {
      answers.github_repositories = [
        { name: "ronjariff/riff-arkivet", private: true, pushedAt: "2026-01-01T00:00:00Z", folder: null },
        { name: "feedback-nat/turne", private: false, pushedAt: null, folder: ROOT },
      ];
      answers.github_clone_repository = true;
      await click(".start button", "Open from GitHub…");
      await vi.waitUntil(() => text().includes("WDJB-MJHT"));
      await click("[role=dialog] button", "Copy code and open GitHub");
      approve({ status: "connected", login: "ronjariff" });
      await vi.waitUntil(() => text().includes("ronjariff/riff-arkivet"));
    });

    it("gets the repository and opens its folder", async () => {
      expect(submit().disabled || submit().ariaDisabled === "true").toBe(true);
      await pick("ronjariff/riff-arkivet");
      await vi.waitUntil(() => text().includes("~/Documents/riff-arkivet"));
      await click("[role=dialog] button", "Get and open");
      await vi.waitUntil(() => !dialog());
      expect(sent.github_clone_repository).toEqual([
        { repository: "ronjariff/riff-arkivet", folder: "/Users/ronja/Documents/riff-arkivet" },
      ]);
      await vi.waitUntil(() => topBar()!.textContent!.includes("riff-arkivet"));
      expect(document.body.textContent).toContain("riff-arkivet is now on your Mac");
    });

    it("shows the date of a change more than a week old", () => {
      expect(text()).toContain("Changed January 1, 2026");
    });

    it("opens the folder when the repository is on this Mac already", async () => {
      expect(text()).toContain("Already on your Mac");
      await pick("feedback-nat/turne");
      await click("[role=dialog] button", "Open folder");
      await vi.waitUntil(() => all(".files__file").length === 2);
      expect(calls).not.toContain("github_clone_repository");
    });

    it("finds by name, and does not get what is not in the list", async () => {
      await pick("ronjariff/riff-arkivet");
      const input = document.querySelector<HTMLInputElement>("[role=dialog] input")!;
      input.value = "TURNE";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await vi.waitUntil(() => !text().includes("ronjariff/riff-arkivet"));
      expect(text()).toContain("feedback-nat/turne");
      submit().click();
      input.value = "jazz";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await vi.waitUntil(() => text().includes('No repository has "jazz" in its name'));
      expect(calls).not.toContain("github_clone_repository");
    });

    it("tells when the folder is taken or GitHub says no", async () => {
      answers.github_clone_repository = false;
      await pick("ronjariff/riff-arkivet");
      await click("[role=dialog] button", "Get and open");
      await vi.waitUntil(() => text().includes("already a folder with that name"));
      answers.github_clone_repository = new Error("the line went dead");
      await click("[role=dialog] button", "Get and open");
      await vi.waitUntil(() => text().includes("the line went dead"));
      expect(text()).not.toContain("already a folder with that name");
    });

    it("looks again when the user comes back, and connects again when the access is gone", async () => {
      answers.github_repositories = [];
      window.dispatchEvent(new Event("focus"));
      await vi.waitUntil(() => text().includes("mdHaus cannot use any repositories yet"));
      answers.github_repositories = null;
      window.dispatchEvent(new Event("focus"));
      await vi.waitUntil(() => text().includes("WDJB-MJHT"));
    });
  });

  describe("publishing a folder to GitHub", () => {
    const text = () => dialog()?.textContent ?? "";
    const git = () => document.querySelector(".git__body")?.textContent ?? "";
    const submit = () => document.querySelector<HTMLButtonElement>("[role=dialog] [type=submit]")!;
    const isOff = (button: HTMLButtonElement) => button.disabled || button.ariaDisabled === "true";
    const publish = () => click("[role=dialog] [type=submit]", "Publish");
    const files = NAMES;

    async function openGitPanel() {
      await click("main button, .shell button", "Open folder");
      await vi.waitUntil(() => all(".files__file").length === 2);
      await click(".shell button", "Git");
    }

    async function openForm() {
      await click(".git__body button", "Publish to GitHub…");
      await vi.waitUntil(() => text().includes("WDJB-MJHT"));
      await click("[role=dialog] button", "Copy code and open GitHub");
      approve({ status: "connected", login: "ronjariff" });
      await vi.waitUntil(() => text().includes("Who can see it?"));
      await vi.waitUntil(() => !text().includes("Looking for files"));
    }

    beforeEach(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: vi.fn() },
        configurable: true,
      });
      answers.can_publish_folder = true;
      answers.files_to_publish = { files, tooLarge: [], hasHistory: false };
    });

    it("shows what is sent, then creates, commits and sends it", async () => {
      await openGitPanel();
      expect(document.querySelector(".status-bar")!.textContent).toContain("Only on your Mac");
      await openForm();
      expect(document.querySelector<HTMLInputElement>("[role=dialog] input")!.value).toBe("songs");
      expect(text()).toContain("2 files are included");
      expect(text()).toContain(FIRST);
      expect(text()).not.toContain("earlier versions");
      answers.can_publish_folder = false;
      answers.read_workspace_git_info = { branch: "main", remoteName: "origin" };
      await publish();
      await vi.waitUntil(() => document.body.textContent!.includes("songs is now on GitHub"));

      expect(sent.github_create_repository).toEqual([
        { organization: null, name: "songs", private: true, newFolder: null },
      ]);
      expect(sent.github_publish_folder).toEqual([
        {
          repository: "ronjariff/riff-arkivet",
          folder: ROOT,
          files,
          message: "docs: first files",
        },
      ]);
      expect(sent.git_push_workspace).toEqual([{ workspacePath: ROOT }]);
      expect(dialog()).toBeNull();
      expect(git()).toContain("Pull");
      expect(git()).not.toContain("Publish");
    });

    it("saves the edited files first", async () => {
      answers.write_markdown_file = { path: `${ROOT}/${FIRST}`, content: "Louder" };
      await openFirstFile();
      const view = EditorView.findFromDOM(document.querySelector<HTMLElement>(".cm-editor")!)!;
      view.dispatch({ changes: { from: 0, insert: "Louder " }, userEvent: "input.type" });
      await click(".shell button", "Git");
      await openForm();
      await publish();
      await vi.waitUntil(() => calls.includes("github_publish_folder"));
      expect(sent.write_markdown_file![0]).toMatchObject({ path: `${ROOT}/${FIRST}` });
      expect(calls.indexOf("write_markdown_file")).toBeLessThan(
        calls.indexOf("github_create_repository"),
      );
    });

    it("warns before all can read it, and tells about earlier versions", async () => {
      answers.files_to_publish = { files, tooLarge: [], hasHistory: true };
      await openGitPanel();
      await openForm();
      expect(text()).toContain("earlier versions are included");
      expect(text()).not.toContain("Everyone can read the files");
      await click("[role=dialog] button, [role=dialog] label", "Public");
      await vi.waitUntil(() => text().includes("Everyone can read the files"));
    });

    it("does not publish what GitHub refuses, nothing, or an unread folder", async () => {
      answers.files_to_publish = { files, tooLarge: ["film.mov"], hasHistory: false };
      await openGitPanel();
      await openForm();
      expect(text()).toContain("over 100 MB. Move them out of the folder: film.mov");
      expect(isOff(submit())).toBe(true);
      answers.files_to_publish = { files: [], tooLarge: [], hasHistory: false };
      window.dispatchEvent(new Event("focus"));
      await vi.waitUntil(() => text().includes("There are no files in the folder yet"));
      expect(isOff(submit())).toBe(true);
      answers.files_to_publish = new Error("git is missing");
      window.dispatchEvent(new Event("focus"));
      await vi.waitUntil(() => text().includes("git is missing"));
      expect(isOff(submit())).toBe(true);
      answers.files_to_publish = { files, tooLarge: [], hasHistory: false };
      window.dispatchEvent(new Event("focus"));
      await vi.waitUntil(() => !isOff(submit()));
      expect(calls).not.toContain("github_create_repository");
    });

    it("goes on where it stopped when the files could not be committed", async () => {
      answers.github_publish_folder = new Error("disk full");
      await openGitPanel();
      await openForm();
      await publish();
      await vi.waitUntil(() => text().includes("disk full"));
      delete answers.github_publish_folder;
      await publish();
      await vi.waitUntil(() => calls.includes("git_push_workspace"));
      expect(sent.github_create_repository).toHaveLength(1);
      expect(sent.github_publish_folder).toHaveLength(2);
    });

    it("is not offered for a folder that has a place already", async () => {
      answers.can_publish_folder = false;
      await openGitPanel();
      await vi.waitUntil(() => git().includes("not a git repository with a remote"));
      expect(git()).not.toContain("Publish");
      expect(document.querySelector(".status-bar")!.textContent).not.toContain("Only on your Mac");
    });
  });

  describe("a VitePress site", () => {
    const file = (path: string) => ({ name: path.split("/").pop()!, path, kind: "file", children: [] });
    const config = `export default defineConfig({ themeConfig: { sidebar: [
      { text: 'Second song', link: '/${SECOND.replace(".md", "")}' },
      { text: 'First song', link: '/${FIRST.replace(".md", "")}' },
      { text: 'Lost tape', link: '/lost-tape' },
    ] } })`;
    const rows = () => all(".files__list li").map((row) => row.querySelector(".mh-row__name")!.textContent);

    beforeEach(async () => {
      disk[`${ROOT}/${FIRST}`] =
        `# One\n\n::: tip\nTune\n:::\n\n[next](/${SECOND.replace(".md", "")}) [gone](/gone) [web](https://example.com/)\n`;
      disk[`${ROOT}/extra.md`] = "# Extra";
      answers.list_markdown_tree = [
        { name: ".vitepress", path: `${ROOT}/.vitepress`, kind: "dir", children: [] },
        ...Object.keys(disk).map(file),
      ];
      answers.read_docs_config = config;
      await click("main button, .shell button", "Open folder");
      await vi.waitUntil(() => rows()[0] === "Second song");
    });

    it("lists the pages as the sidebar does, and the folders on request", async () => {
      expect(rows()).toEqual(["Second song", "First song", "Lost tape", "Not in the sidebar"]);
      expect(byText(".files__missing", "Lost tape")!.textContent).toContain("Not found");
      await click(".mh-segments__item", "Folders");
      await vi.waitUntil(() => rows().includes(FIRST));
      expect(rows()).not.toContain("Second song");
    });

    it("shows a page as the site does, and follows its links", async () => {
      await click(".files__file .mh-row", "First song");
      await vi.waitUntil(() => document.querySelector(".docs-box--tip"));
      await click(".markdown-preview a", "web");
      await vi.waitUntil(() => opened.length > 0);
      expect(opened).toEqual(["https://example.com/"]);
      await click(".markdown-preview a", "gone");
      await vi.waitUntil(() => document.body.textContent!.includes("Could not open the link: /gone"));
      await click(".markdown-preview a", "next");
      await vi.waitUntil(() => documentBar()!.textContent!.includes(SECOND));
    });

    it("opens the group around the open file", async () => {
      await click(".files__folder", "Not in the sidebar");
      await click(".files__file .mh-row", "extra.md");
      await vi.waitUntil(() => document.querySelector(".mh-row--active .mh-row__name")?.textContent === "extra.md");
    });

    it("says why it shows the folders when the sidebar is made by code", async () => {
      answers.read_docs_config = "export default { themeConfig: { sidebar: makeSidebar() } }";
      answers.list_markdown_tree = [...(answers.list_markdown_tree as object[])];
      await emit("workspace-tree-changed", { root: ROOT });
      await vi.waitUntil(() => document.body.textContent!.includes("cannot read the sidebar"));
      expect(rows()).toContain(FIRST);
    });
  });
});
