import { describe, expect, it } from "vitest";
import { createCommands } from "./registry";
import { buildShortcutGroups, findCommandForEvent } from "./shortcuts";
import { createTestContext } from "./testContext";

const commands = createCommands(createTestContext());

function press(key: string, modifiers: KeyboardEventInit = {}, options = {}) {
  const event = new KeyboardEvent("keydown", { key, ...modifiers });
  return findCommandForEvent(commands, event, { apple: true, typing: false, ...options })?.id;
}

const meta = { metaKey: true };

describe("findCommandForEvent", () => {
  it.each([
    ["k", meta, "help.palette"],
    ["o", meta, "file.open"],
    ["O", { ...meta, shiftKey: true }, "folder.open"],
    ["s", meta, "file.save"],
    ["S", { ...meta, shiftKey: true }, "file.saveAs"],
    ["p", meta, "export.print"],
    ["ArrowDown", { ...meta, altKey: true }, "file.next"],
    ["ArrowUp", { ...meta, altKey: true }, "file.previous"],
    ["f", meta, "document.find"],
    ["\\", meta, "view.syntax"],
    ["Enter", { ...meta, shiftKey: true }, "view.focus"],
    ["/", meta, "help.shortcuts"],
    ["/", { ...meta, shiftKey: true }, "help.shortcuts"],
    ["?", { ...meta, shiftKey: true }, "help.shortcuts"],
    ["?", { shiftKey: true }, "help.shortcuts"],
    ["Escape", {}, "view.closePanel"],
    ["1", meta, "view.layout.split"],
    ["2", meta, "view.layout.editor"],
    ["3", meta, "view.layout.preview"],
    [",", meta, "settings.open"],
    ["L", { ...meta, shiftKey: true }, "ai.send"],
    ["-", meta, "settings.fontSize.decrease"],
  ])("maps %s with %o to %s", (key, modifiers, id) => {
    expect(press(key, modifiers)).toBe(id);
  });

  it("finds ⌥ chords by the key, not by the character ⌥ turns it into", () => {
    const alt = { ...meta, altKey: true };
    expect(press("ç", { ...alt, code: "KeyC" })).toBe("git.commit");
    expect(press("Ç", { ...alt, shiftKey: true, code: "KeyC" })).toBe("file.copyPath");
    expect(press("∂", { ...alt, code: "KeyD" })).toBe("document.diff");
    expect(press("∫", { ...alt, code: "KeyB" })).toBe("view.documentPanel");
  });

  it("makes the text larger with ⌘+ on any keyboard layout", () => {
    expect(press("+", meta)).toBe("settings.fontSize.increase");
    expect(press("+", { ...meta, shiftKey: true })).toBe("settings.fontSize.increase");
    expect(press("=", meta)).toBe("settings.fontSize.increase");
  });

  it("ignores plain keys and chords with extra modifiers", () => {
    expect(press("s")).toBeUndefined();
    expect(press("s", { ...meta, altKey: true })).toBeUndefined();
  });

  it("uses Ctrl instead of ⌘ outside macOS", () => {
    expect(press("k", { ctrlKey: true }, { apple: false })).toBe("help.palette");
    expect(press("k", { ctrlKey: true })).toBeUndefined();
  });

  it("lets ? through while typing, but not ⌘K or Esc", () => {
    const typing = { typing: true };
    expect(press("?", { shiftKey: true }, typing)).toBeUndefined();
    expect(press("k", meta, typing)).toBe("help.palette");
    expect(press("Escape", {}, typing)).toBe("view.closePanel");
  });
});

describe("buildShortcutGroups", () => {
  it("lists every command that has a shortcut, once", () => {
    const listed = buildShortcutGroups(commands, (key) => key).flatMap((group) => group.items);
    const expected = commands.filter((command) => command.shortcuts).map((command) => command.id);
    expect(listed.map((item) => item.id).sort()).toEqual(expected.sort());
  });
});
