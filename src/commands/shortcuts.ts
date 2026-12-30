import { matchesKeys, parseKeys } from "@grundtone/vue";
import { COMMAND_GROUPS, commandLabel, type Command, type Translate } from "./types";

/** Chords with ⌘/Ctrl and Esc work everywhere; bare keys such as `?` must not steal typed text. */
function worksWhileTyping(chord: string): boolean {
  const keys = parseKeys(chord);
  return keys.includes("mod") || keys.includes("esc");
}

const LETTER_CODE = /^Key([A-Z])$/;

/**
 * ⌥ turns letters into other characters on macOS (⌥C is "ç"), and "+" is written with or without
 * ⇧ depending on the keyboard layout. Rewrites those events to the key that was meant.
 */
function intendedKey(event: KeyboardEvent): KeyboardEvent {
  const letter = event.altKey ? LETTER_CODE.exec(event.code)?.[1] : undefined;
  const plus = event.metaKey || event.ctrlKey ? event.key === "+" || event.key === "=" : false;
  if (!letter && !plus) {
    return event;
  }

  return new KeyboardEvent("keydown", {
    key: letter?.toLowerCase() ?? "+",
    code: event.code,
    metaKey: event.metaKey,
    ctrlKey: event.ctrlKey,
    altKey: event.altKey,
    shiftKey: plus ? false : event.shiftKey,
  });
}

export function findCommandForEvent(
  commands: readonly Command[],
  event: KeyboardEvent,
  options: { apple: boolean; typing: boolean },
): Command | undefined {
  const intended = intendedKey(event);
  return commands.find((command) =>
    command.shortcuts?.some(
      (chord) =>
        (!options.typing || worksWhileTyping(chord)) && matchesKeys(intended, chord, options.apple),
    ),
  );
}

export interface ShortcutGroup {
  title: string;
  items: { id: string; label: string; keys: string }[];
}

export function buildShortcutGroups(commands: readonly Command[], t: Translate): ShortcutGroup[] {
  return COMMAND_GROUPS.map((group) => ({
    title: t(`commands.groups.${group}`),
    items: commands.flatMap((command) => {
      const keys = command.shortcuts?.[0];
      return command.group === group && keys
        ? [{ id: command.id, label: commandLabel(command, t), keys }]
        : [];
    }),
  })).filter((group) => group.items.length > 0);
}
