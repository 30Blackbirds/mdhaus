import type { Command, Translate } from "../commands/types";
import da from "../example/da.md?raw";
import de from "../example/de.md?raw";
import en from "../example/en.md?raw";
import es from "../example/es.md?raw";
import nb from "../example/nb.md?raw";
import sv from "../example/sv.md?raw";
import type { Locale } from "../i18n/types";
import { loadRecentFiles, loadRecentFolders } from "../types/recent";
import type { DocsFile } from "./docsTemplates";
import { withNames } from "./help";

const TEXTS: Record<Locale, string> = { da, de, en, es, nb, sv };
const SHOWN_KEY = "open-mdhaus-example-shown";

/** The pages of the example project. Each `# ` heading starts one, and the first is the front page. */
export function exampleFiles(locale: Locale, commands: readonly Command[], t: Translate): DocsFile[] {
  return withNames(TEXTS[locale], commands, t)
    .split(/^(?=# )/m)
    .map((page, index) => ({
      path: `${index + 1} ${page.slice(2, page.indexOf("\n"))}.md`,
      content: `${page.trim()}\n`,
    }));
}

/** True once, and only for someone who has not opened anything in mdHaus before. */
export function takeFirstStart(): boolean {
  const first =
    localStorage.getItem(SHOWN_KEY) === null &&
    loadRecentFolders().length === 0 &&
    loadRecentFiles().length === 0;
  localStorage.setItem(SHOWN_KEY, "true");
  return first;
}
