import { beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";

const invoke = vi.hoisted(() => vi.fn());
const open = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({ invoke }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ open }));
vi.mock("../i18n/useI18n", async () => {
  const { createI18n } = await import("../i18n");
  return { useI18n: () => createI18n() };
});

import { loadPreferences } from "../types/preferences";
import { useAiApp } from "./useAiApp";

const FILE = "/songs/tour/setlist.md";
const writeText = vi.fn();

function setup() {
  const preferences = loadPreferences();
  const notify = vi.fn();
  const ai = useAiApp({ preferences, workspaceRoot: ref("/songs"), notify });
  return { ai, notify, preferences };
}

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});

describe("useAiApp", () => {
  it("copies the relative or the full path", async () => {
    const { ai } = setup();
    await ai.copyPath(FILE);
    await ai.copyPath(FILE, true);
    expect(writeText.mock.calls).toEqual([["tour/setlist.md"], [FILE]]);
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
      appId: "claude",
      path: FILE,
      pickedApp: null,
    });
  });

  it("gives Claude Code the folder", async () => {
    const { ai, preferences } = setup();
    preferences.aiApp = "claude-code";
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
    expect(preferences.aiApp).toBe("claude");

    open.mockResolvedValue("/Applications/Zed.app");
    await ai.choose("other");
    expect(preferences.aiApp).toBe("other");
    expect(ai.appName.value).toBe("Zed");
  });
});
