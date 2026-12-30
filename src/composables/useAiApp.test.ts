import { beforeEach, describe, expect, it, vi } from "vitest";
import { reactive, ref } from "vue";

const invoke = vi.hoisted(() => vi.fn());
const open = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({ invoke }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ open }));
vi.mock("../i18n/useI18n", async () => {
  const { createI18n } = await import("../i18n");
  return { useI18n: () => createI18n() };
});

import type { AiAppId } from "../lib/aiReference";
import { loadPreferences } from "../types/preferences";
import { useAiApp } from "./useAiApp";

const FILE = "/songs/tour/setlist.md";
const SOURCE = "# Setlist\n\nIntro\nVerse\nOutro";
const writeText = vi.fn();
const write = vi.fn();

function setup(app: AiAppId | null = "cursor", readText: () => string | Promise<string> = () => SOURCE) {
  const preferences = reactive(loadPreferences());
  preferences.aiApp = app;
  const notify = vi.fn();
  const askForApp = vi.fn();
  const ai = useAiApp({ preferences, workspaceRoot: ref("/songs"), notify, readText, askForApp });
  return { ai, askForApp, notify, preferences };
}

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  Object.defineProperty(navigator, "clipboard", { value: { write, writeText }, configurable: true });
});

describe("useAiApp", () => {
  it("copies the relative or the full path", async () => {
    const { ai } = setup();
    await ai.copyPath(FILE);
    await ai.copyPath(FILE, true);
    expect(writeText.mock.calls).toEqual([["tour/setlist.md"], [FILE]]);
  });

  it("asks which AI to use the first time, and then goes on", async () => {
    expect(loadPreferences().aiApp).toBeNull();
    const { ai, askForApp } = setup(null);
    await ai.send(FILE);
    expect(writeText).not.toHaveBeenCalled();

    await ai.choose("codex");
    await askForApp.mock.calls[0]![0]();
    expect(writeText).toHaveBeenCalledWith("@tour/setlist.md");
  });

  it("gives a chat the text", async () => {
    const { ai, preferences } = setup("chatgpt");
    await ai.send(FILE, { from: 3, to: 4 });
    expect(writeText).toHaveBeenCalledWith("tour/setlist.md lines 3-4:\n\nIntro\nVerse");
    expect(invoke).not.toHaveBeenCalled();

    preferences.aiMode = "open";
    await ai.send(FILE);
    expect(writeText).toHaveBeenLastCalledWith(`tour/setlist.md:\n\n${SOURCE}`);
    expect(invoke).toHaveBeenCalledWith("open_in_app", expect.objectContaining({ appId: "chatgpt" }));
  });

  it("copies the text of a file that has to be read first", async () => {
    class Item {
      constructor(readonly parts: Record<string, Promise<string>>) {}
    }
    vi.stubGlobal("ClipboardItem", Item);
    const { ai } = setup("claude", () => Promise.resolve(SOURCE));
    await ai.send(FILE);
    const [item] = write.mock.calls[0]![0] as Item[];
    expect(await item!.parts["text/plain"]).toBe(`tour/setlist.md:\n\n${SOURCE}`);
    vi.unstubAllGlobals();
  });

  it("has no program to open for a chat in the browser", async () => {
    const { ai, preferences } = setup("browser");
    preferences.aiMode = "open";
    await ai.send(FILE);
    expect(ai.canOpen.value).toBe(false);
    expect(writeText).toHaveBeenCalledOnce();
    expect(invoke).not.toHaveBeenCalled();
  });

  it("lists what is on this Mac first", async () => {
    const { ai } = setup();
    expect(ai.options.value).toHaveLength(1);
    invoke.mockResolvedValue(["kiro", "opencode"]);
    await ai.findInstalled();
    const [here, others] = ai.options.value;
    expect(here!.options.map(({ value }) => value)).toEqual(["kiro", "opencode"]);
    expect(others!.options.map(({ value }) => value)).not.toContain("kiro");
    expect(others!.options.slice(-1)[0]!.value).toBe("other");
  });

  it("only copies the reference by default", async () => {
    const { ai } = setup();
    await ai.send(FILE, { from: 3, to: 5 });
    expect(writeText).toHaveBeenCalledWith("@tour/setlist.md#L3-5");
    expect(invoke).not.toHaveBeenCalled();
  });

  it("opens the file in the app when that is what Send does", async () => {
    const { ai, preferences } = setup();
    preferences.aiMode = "open";
    await ai.send(FILE);
    expect(writeText).toHaveBeenCalledWith("@tour/setlist.md");
    expect(invoke).toHaveBeenCalledWith("open_in_app", {
      appId: "cursor",
      path: FILE,
      pickedApp: null,
    });
  });

  it.each(["claude-code", "codex", "gemini-cli", "mistral-vibe", "opencode"] as const)("gives %s the folder", async (app) => {
    const { ai } = setup(app);
    await ai.openInApp(FILE);
    expect(invoke).toHaveBeenCalledWith("open_in_app", expect.objectContaining({ path: "/songs" }));
  });

  it("says so when the app cannot be opened", async () => {
    const { ai, notify } = setup();
    invoke.mockRejectedValue("not installed");
    await ai.openInApp(FILE);
    expect(notify).toHaveBeenLastCalledWith("error", expect.stringContaining("not installed"));
  });

  it("does not claim to have copied when copying fails", async () => {
    const { ai, notify } = setup();
    writeText.mockRejectedValue(new Error("denied"));
    await ai.openInApp(FILE);
    expect(notify.mock.calls.map(([kind]) => kind)).toEqual(["error"]);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("keeps the previous app when no program is picked", async () => {
    const { ai, preferences } = setup();
    open.mockResolvedValue(null);
    await ai.choose("other");
    expect(preferences.aiApp).toBe("cursor");

    open.mockResolvedValue("/Applications/Zed.app");
    await ai.choose("other");
    expect(preferences.aiApp).toBe("other");
    expect(ai.appName.value).toBe("Zed");
  });
});
