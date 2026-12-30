import { createApp, defineComponent, h, nextTick, ref, type App } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCommands } from "../commands/registry";
import { createTestContext } from "../commands/testContext";
import { runCommand } from "../commands/types";
import paths from "../commands/fixtures/files.da.seed-42.json";
import { useKeyboardShortcuts } from "../composables/useKeyboardShortcuts";
import { createI18n, installI18n } from "../i18n";
import CommandPalette from "./CommandPalette.vue";

const files = paths.map((path) => ({ path, name: path.split("/").pop()!, relativePath: path }));

describe("CommandPalette", () => {
  const paletteOpen = ref(false);
  const save = vi.fn();
  const openFile = vi.fn();
  let app: App;

  beforeEach(() => {
    vi.stubGlobal("navigator", { platform: "MacIntel", userAgent: "Mac", language: "da" });
    createI18n().setLocale("da");
    document.body.innerHTML = '<div id="app"></div><div id="editor" contenteditable="true"></div>';
    const commands = createCommands(createTestContext({ paletteOpen, save }));
    app = createApp(
      defineComponent(() => {
        useKeyboardShortcuts(commands, runCommand);
        return () =>
          h(CommandPalette, {
            open: paletteOpen.value,
            "onUpdate:open": (value: boolean) => (paletteOpen.value = value),
            commands,
            files,
            onRun: runCommand,
            onOpenFile: openFile,
          });
      }),
    );
    installI18n(app);
    app.mount("#app");
  });

  afterEach(() => {
    app.unmount();
    paletteOpen.value = false;
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  const input = () => document.querySelector<HTMLInputElement>('[role="combobox"]')!;
  const active = () => document.querySelector('[aria-selected="true"]')?.textContent;

  async function press(target: Element, key: string, init: KeyboardEventInit = {}) {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    await nextTick();
    await nextTick();
    return event;
  }

  async function openWith(query: string) {
    await press(document.querySelector("#editor")!, "k", { metaKey: true });
    input().value = query;
    input().dispatchEvent(new Event("input"));
    await nextTick();
  }

  it("opens on ⌘K from an editable element and closes on Esc", async () => {
    const event = await press(document.querySelector("#editor")!, "k", { metaKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(input()).not.toBeNull();

    await press(input(), "Escape");
    expect(paletteOpen.value).toBe(false);
  });

  it("shows the shortcut on the row", async () => {
    await openWith("gem som");
    expect(active()).toMatch(/Gem som.*⇧.*⌘.*S/);
  });

  it("moves with the arrow keys and runs the active command on Enter", async () => {
    await openWith("gem");
    expect(active()).toContain("Gem");
    await press(input(), "ArrowDown");
    expect(active()).toContain("Gem som");
    await press(input(), "ArrowUp");
    await press(input(), "Enter");
    expect(save).toHaveBeenCalledOnce();
    expect(paletteOpen.value).toBe(false);
  });

  it("opens the chosen file", async () => {
    await openWith(files[0].relativePath);
    await press(input(), "Enter");
    expect(openFile).toHaveBeenCalledWith(files[0].path);
  });

  it("lets a command keep the focus it takes", async () => {
    const editor = document.querySelector<HTMLElement>("#editor")!;
    editor.tabIndex = 0;
    const search = document.body.appendChild(document.createElement("input"));
    save.mockImplementationOnce(() => search.focus());

    editor.focus();
    await openWith("gem");
    await press(input(), "Enter");
    expect(save).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(search);
  });
});
