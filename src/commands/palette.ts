import type { CommandPaletteGroup, CommandPaletteItem } from "@grundtone/vue";
import {
  COMMAND_GROUPS,
  commandLabel,
  isCommandEnabled,
  isCommandVisible,
  type Command,
  type Translate,
} from "./types";

const FILE_ITEM_PREFIX = "file:";
const MAX_FILE_RESULTS = 20;

export interface PaletteFile {
  path: string;
  name: string;
  relativePath: string;
}

function normalise(text: string): string {
  return text.toLocaleLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

/** Every word in the query must appear in at least one of the fields. */
export function matchesQuery(query: string, fields: readonly string[]): boolean {
  const haystack = fields.map(normalise);
  return normalise(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.some((field) => field.includes(word)));
}

export function buildPaletteGroups(input: {
  commands: readonly Command[];
  files: readonly PaletteFile[];
  query: string;
  t: Translate;
}): CommandPaletteGroup[] {
  const { commands, files, query, t } = input;

  const groups = COMMAND_GROUPS.map((group) => {
    const label = t(`commands.groups.${group}`);
    const items: CommandPaletteItem[] = commands
      .filter((command) => command.group === group && command.palette !== false)
      .filter(isCommandVisible)
      .map((command) => ({
        id: command.id,
        title: commandLabel(command, t),
        disabled: !isCommandEnabled(command),
      }))
      .filter((item) => matchesQuery(query, [item.title, label]));
    return { label, items };
  });

  if (query.trim()) {
    const label = t("commands.groups.goToFile");
    groups.push({
      label,
      items: files
        .filter((file) => matchesQuery(query, [file.name, file.relativePath, label]))
        .slice(0, MAX_FILE_RESULTS)
        .map((file) => ({
          id: `${FILE_ITEM_PREFIX}${file.path}`,
          title: file.name,
          detail: file.relativePath,
          icon: "file-text",
        })),
    });
  }

  return groups.filter((group) => group.items.length > 0);
}

/** Path of a "Go to file" row, or null for a command row. */
export function paletteItemFilePath(id: string): string | null {
  return id.startsWith(FILE_ITEM_PREFIX) ? id.slice(FILE_ITEM_PREFIX.length) : null;
}
