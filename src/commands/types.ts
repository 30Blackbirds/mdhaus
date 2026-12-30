export const COMMAND_GROUPS = [
  "file",
  "ai",
  "view",
  "document",
  "folder",
  "git",
  "export",
  "settings",
  "help",
] as const;

export type CommandGroupId = (typeof COMMAND_GROUPS)[number];

export type Translate = (key: string, params?: Record<string, string | number>) => string;

export interface Command {
  id: string;
  group: CommandGroupId;
  /** i18n key. For a toggle: the action when it is off ("Turn on …"). */
  labelKey: string;
  /** Values for the placeholders in the label, e.g. the app name. */
  labelParams?: () => Record<string, string>;
  /** Grundtone icon shown in menus. */
  icon?: string;
  /** i18n key shown before the label, e.g. "Theme: Dark". */
  labelPrefixKey?: string;
  toggle?: {
    isOn: () => boolean;
    /** i18n key for the action when it is on ("Turn off …"). */
    onLabelKey: string;
  };
  /** Chords in GTKbd notation, e.g. `shift+mod+s`. The first one is displayed. */
  shortcuts?: string[];
  /** Return `false` when there was nothing to do, so the key event passes through. */
  run: () => unknown;
  /** The command is hidden while this is false. */
  when?: () => boolean;
  /** The command is shown but cannot run while this is false. */
  enabled?: () => boolean;
  /** `false` keeps the command out of the palette (it still has a shortcut). */
  palette?: boolean;
}

export function commandLabel(command: Command, t: Translate): string {
  const label = t(command.toggle?.isOn() ? command.toggle.onLabelKey : command.labelKey, command.labelParams?.());
  return command.labelPrefixKey ? `${t(command.labelPrefixKey)}: ${label}` : label;
}

export function isCommandVisible(command: Command): boolean {
  return command.when?.() ?? true;
}

export function isCommandEnabled(command: Command): boolean {
  return isCommandVisible(command) && (command.enabled?.() ?? true);
}

/** Runs the command if it is enabled. Returns false only when the command had nothing to do. */
export function runCommand(command: Command): boolean {
  return !isCommandEnabled(command) || command.run() !== false;
}
