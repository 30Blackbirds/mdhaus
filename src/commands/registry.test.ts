import { parseKeys } from "@grundtone/vue";
import { ref } from "vue";
import { describe, expect, it, vi } from "vitest";
import rust from "../../src-tauri/src/lib.rs?raw";
import { createI18n, messages } from "../i18n";
import { SUPPORTED_LOCALES } from "../i18n/types";
import { createCommands, NATIVE_MENU_COMMANDS } from "./registry";
import { createTestContext } from "./testContext";
import { COMMAND_GROUPS, commandLabel, runCommand, type Command } from "./types";

const commands = createCommands(createTestContext());
const ids = commands.map((command) => command.id);

/** Native menu item id -> the event it sends. */
const nativeEvents = Object.fromEntries(
  [...rust.matchAll(/"(\w+)" => Some\("(menu-[a-z-]+)"\)/g)].map(([, id, event]) => [id, event]),
);

function normaliseChord(chord: string): string {
  return parseKeys(chord.toLowerCase()).sort().join("+");
}

function message(locale: keyof typeof messages, key: string): unknown {
  return key
    .split(".")
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], messages[locale]);
}

function byId(list: readonly Command[], id: string): Command {
  const command = list.find((candidate) => candidate.id === id);
  if (!command) throw new Error(`No command ${id}`);
  return command;
}

describe("command registry", () => {
  it("has unique ids", () => {
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has unique shortcuts, whatever order the keys are written in", () => {
    const chords = commands
      .flatMap((command) => command.shortcuts ?? [])
      .map(normaliseChord);
    expect(new Set(chords).size).toBe(chords.length);
  });

  it("uses every group", () => {
    expect(new Set(commands.map((command) => command.group))).toEqual(new Set(COMMAND_GROUPS));
  });

  it.each(SUPPORTED_LOCALES)("has a label for every command and group in %s", (locale) => {
    const keys = [
      ...COMMAND_GROUPS.map((group) => `commands.groups.${group}`),
      ...commands.flatMap((command) => [
        command.labelKey,
        ...(command.toggle ? [command.toggle.onLabelKey] : []),
        ...(command.labelPrefixKey ? [command.labelPrefixKey] : []),
      ]),
    ];
    const missing = keys.filter((key) => {
      const text = message(locale, key);
      return typeof text !== "string" || text.trim() === "";
    });
    expect(missing).toEqual([]);
  });

  it.each(SUPPORTED_LOCALES)("gives toggles a different label for each state in %s", (locale) => {
    for (const command of commands) {
      if (command.toggle) {
        expect(message(locale, command.labelKey)).not.toBe(message(locale, command.toggle.onLabelKey));
      }
    }
  });

  it("only refers to commands that exist from the native menu", () => {
    expect(ids).toEqual(expect.arrayContaining(Object.values(NATIVE_MENU_COMMANDS)));
  });

  it("handles every event the native menu sends", () => {
    expect(Object.keys(NATIVE_MENU_COMMANDS).sort()).toEqual(Object.values(nativeEvents).sort());
  });

  it("has the same shortcuts as the native menu", () => {
    const items = rust.matchAll(/with_id\(\s*app,\s*"(\w+)",\s*"[^"]*",\s*true,\s*Some\("([^"]+)"\)/g);
    const accelerators = [...items].map(([, id, keys]) => [
      NATIVE_MENU_COMMANDS[nativeEvents[id]],
      normaliseChord(keys.replace("CmdOrCtrl", "mod").replace("\\\\", "\\")),
    ]);
    expect(accelerators.length).toBeGreaterThan(0);
    for (const [id, chord] of accelerators) {
      expect([id, normaliseChord(byId(commands, id).shortcuts![0])]).toEqual([id, chord]);
    }
  });
});

describe("running commands", () => {
  it("labels a toggle with the action it will perform", () => {
    const spellcheck = ref(false);
    const command = byId(createCommands(createTestContext({ spellcheck })), "settings.spellcheck");
    const t = (key: string) => String(message("da", key));

    expect(commandLabel(command, t)).toBe("Slå stavekontrol til");
    runCommand(command);
    expect(spellcheck.value).toBe(true);
    expect(commandLabel(command, t)).toBe("Slå stavekontrol fra");
  });

  it("puts the chosen app in the label", () => {
    const list = createCommands(createTestContext({ aiAppName: ref("Cursor") }));
    expect(commandLabel(byId(list, "ai.send"), createI18n().t)).toContain("Cursor");
  });

  it("needs an open file for the commands that act on one", () => {
    const save = vi.fn();
    runCommand(byId(createCommands(createTestContext({ hasFile: ref(false), save })), "file.save"));
    expect(save).not.toHaveBeenCalled();
  });

  it("does not run a disabled or hidden command", () => {
    const commit = vi.fn();
    const clean = createCommands(createTestContext({ hasChanges: ref(false), commit }));
    const noRepo = createCommands(createTestContext({ hasGitRepo: ref(false), commit }));

    runCommand(byId(clean, "git.commit"));
    runCommand(byId(noRepo, "git.commit"));
    expect(commit).not.toHaveBeenCalled();
  });

  it("reports when there was nothing to do", () => {
    expect(runCommand(byId(commands, "view.closePanel"))).toBe(false);
    expect(runCommand(byId(commands, "file.save"))).toBe(true);
  });
});
