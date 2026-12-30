import type { Command, Translate } from "../commands/types";
import da from "../help/da.md?raw";
import de from "../help/de.md?raw";
import en from "../help/en.md?raw";
import es from "../help/es.md?raw";
import nb from "../help/nb.md?raw";
import sv from "../help/sv.md?raw";
import type { Locale } from "../i18n/types";
import { shortcutText } from "./shortcutText";

export interface HelpTopic {
  title: string;
  /** Markdown, with the names in place. */
  text: string;
}

const TEXTS: Record<Locale, string> = { da, de, en, es, nb, sv };
const NAME = /\{([a-z]\w*(?:\.\w+)+)\}/g;

/** The command ids and i18n keys that a text mentions, in the order of the text. */
export function namesIn(text: string): string[] {
  return [...text.matchAll(NAME)].map(([, name]) => name!);
}

export function helpNames(locale: Locale): string[] {
  return namesIn(TEXTS[locale]);
}

/**
 * `{file.save}` in a text becomes the name of the command and its shortcut, and `{panels.files}` the
 * text in the app, so what we write about the app cannot say something else.
 */
export function withNames(text: string, commands: readonly Command[], t: Translate): string {
  return text.replace(NAME, (_, name: string) => {
    const command = commands.find(({ id }) => id === name);
    if (!command) {
      return `**${t(name)}**`;
    }
    const keys = command.shortcuts?.[0];
    // Not commandLabel: the help says what a toggle turns on, whatever its state is.
    const label = `**${t(command.labelKey, command.labelParams?.())}**`;
    // The backslash of ⌘\ would escape what comes after it.
    return keys ? `${label} (${shortcutText(keys).replace("\\", "\\\\")})` : label;
  });
}

/** The topics of the help page. */
export function helpTopics(locale: Locale, commands: readonly Command[], t: Translate): HelpTopic[] {
  return withNames(TEXTS[locale], commands, t)
    .split(/^## /m)
    .slice(1)
    .map((topic) => {
      const end = topic.indexOf("\n");
      return { title: topic.slice(0, end), text: topic.slice(end).trim() };
    });
}
