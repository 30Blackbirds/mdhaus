import { inject, provide, type InjectionKey } from "vue";
import { commandLabel, isCommandEnabled, isCommandVisible, type Command } from "../commands/types";
import { useI18n } from "../i18n/useI18n";
import { shortcutText } from "../lib/shortcutText";

interface CommandHost {
  commands: readonly Command[];
  run: (command: Command) => unknown;
}

const COMMANDS_KEY: InjectionKey<CommandHost> = Symbol("mdhaus-commands");

export function provideCommands(host: CommandHost) {
  provide(COMMANDS_KEY, host);
}

/** Buttons and menus run commands by id, so label, shortcut and state come from one place. */
export function useCommands() {
  const host = inject(COMMANDS_KEY);
  if (!host) {
    throw new Error("useCommands must be used below a component that calls provideCommands");
  }
  const { commands, run: runCommand } = host;
  const { t } = useI18n();

  function find(id: string): Command {
    const command = commands.find((candidate) => candidate.id === id);
    if (!command) {
      throw new Error(`Unknown command: ${id}`);
    }
    return command;
  }

  const label = (id: string) => commandLabel(find(id), t);
  const shortcut = (id: string) => {
    const chord = find(id).shortcuts?.[0];
    return chord ? shortcutText(chord) : "";
  };

  return {
    find,
    label,
    shortcut,
    /** Label with the shortcut in brackets, for tooltips. */
    hint: (id: string, text = label(id)) => {
      const keys = shortcut(id);
      return keys ? `${text} (${keys})` : text;
    },
    isEnabled: (id: string) => isCommandEnabled(find(id)),
    isVisible: (id: string) => isCommandVisible(find(id)),
    run: (id: string) => runCommand(find(id)),
  };
}
