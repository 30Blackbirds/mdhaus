import {
  acceptCompletion,
  autocompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from "@codemirror/autocomplete";
import { ensureSyntaxTree } from "@codemirror/language";
import type { EditorState, Extension, Line } from "@codemirror/state";
import { keymap, type EditorView } from "@codemirror/view";
import { displayFolder, relativePath } from "./paths";
import type { TagEntry } from "./tags";
import { fileStem, resolveWikilinkPath, stripExtension } from "./wikilinks";

export interface SuggestionData {
  files: string[];
  tags: TagEntry[];
  workspaceRoot: string | null;
  currentFilePath: string | null;
  t: (key: string) => string;
}

interface SyntaxItem {
  id: string;
  /** What the list shows, and what a trigger such as "-" is compared with. */
  syntax: string;
  /** The text before and after the caret. Inserted text is `syntax` when this is left out. */
  insert?: [before: string, after: string];
  /** Also fits inside a line of text. */
  inline?: boolean;
}

const SYNTAX: SyntaxItem[] = [
  { id: "heading1", syntax: "# " },
  { id: "heading2", syntax: "## " },
  { id: "heading3", syntax: "### " },
  { id: "bulletList", syntax: "- " },
  { id: "numberedList", syntax: "1. " },
  { id: "task", syntax: "- [ ] " },
  { id: "quote", syntax: "> " },
  { id: "inlineCode", syntax: "`…`", insert: ["`", "`"], inline: true },
  { id: "color", syntax: "`#…`", insert: ["`#", "`"], inline: true },
  { id: "codeBlock", syntax: "```", insert: ["```\n", "\n```"] },
  { id: "mermaid", syntax: "```mermaid", insert: ["```mermaid\n", "\n```"] },
  { id: "table", syntax: "| |", insert: ["| ", " |  |\n| --- | --- |\n|  |  |"] },
  { id: "colorPalette", syntax: ":::colors", insert: [":::colors\n#", "\n:::"] },
  {
    id: "colorTable",
    syntax: ":::colors |",
    insert: [":::colors\n| Color | Token | Purpose |\n| --- | --- | --- |\n| #", " |  |  |\n:::"],
  },
  { id: "formula", syntax: "$$", insert: ["$$\n", "\n$$"] },
  { id: "divider", syntax: "---", insert: ["---\n", ""] },
  { id: "link", syntax: "[…](…)", insert: ["[", "]()"], inline: true },
  { id: "bold", syntax: "**…**", insert: ["**", "**"], inline: true },
];

/** The name written after the three backticks, and other names people type for it. */
const CODE_LANGUAGES: [name: string, ...aliases: string[]][] = [
  ["bash", "sh", "shell", "zsh"],
  ["css"],
  ["diff"],
  ["go"],
  ["html"],
  ["java"],
  ["javascript", "js"],
  ["json"],
  ["markdown", "md"],
  ["mermaid"],
  ["php"],
  ["python", "py"],
  ["ruby", "rb"],
  ["rust", "rs"],
  ["scss"],
  ["sql"],
  ["swift"],
  ["toml"],
  ["typescript", "ts"],
  ["vue"],
  ["yaml", "yml"],
];

const MAX_NOTES = 50;

type SuggestionOption = Completion & { syntax?: string };

/** Replaces the typed trigger, and puts the caret where the writing goes on. */
function insertAround(before: string, after = "") {
  return (view: EditorView, _completion: Completion, from: number, to: number) => {
    const indent = /^\s*/.exec(view.state.doc.lineAt(from).text)?.[0] ?? "";
    const indented = (text: string) => text.replace(/\n/g, `\n${indent}`);
    const start = indented(before);
    view.dispatch({
      changes: { from, to, insert: start + indented(after) },
      selection: { anchor: from + start.length },
      scrollIntoView: true,
      userEvent: "input.complete",
    });
  };
}

function isInFrontMatter(state: EditorState, line: Line): boolean {
  if (line.number === 1 || state.doc.line(1).text.trimEnd() !== "---") {
    return false;
  }
  for (let number = 2; number < line.number; number += 1) {
    if (state.doc.line(number).text.trimEnd() === "---") {
      return false;
    }
  }
  return true;
}

/** True in code that began before `from`, so the backticks being typed do not count themselves. */
function isInCode(state: EditorState, from: number, pos: number): boolean {
  const tree = ensureSyntaxTree(state, pos, 50);
  for (let node = tree?.resolveInner(pos, -1) ?? null; node; node = node.parent) {
    if (/^(FencedCode|CodeBlock|InlineCode)$/.test(node.name) && node.from < from) {
      return true;
    }
  }
  return false;
}

function syntaxOptions(items: SyntaxItem[], data: SuggestionData): SuggestionOption[] {
  return items.map((item) => ({
    label: data.t(`suggestions.${item.id}`),
    syntax: item.syntax.trimEnd(),
    apply: insertAround(...(item.insert ?? [item.syntax, ""])),
  }));
}

function matchesQuery(item: SyntaxItem, query: string, data: SuggestionData): boolean {
  const words = `${data.t(`suggestions.${item.id}`)} ${item.id}`.toLowerCase();
  return words.startsWith(query) || words.includes(` ${query}`);
}

function languageOptions(query: string, blockIsEmpty: boolean, data: SuggestionData): SuggestionOption[] {
  const [open, close] = blockIsEmpty ? ["\n", "\n```"] : ["", ""];
  const names = CODE_LANGUAGES.filter((all) => all.some((name) => name.startsWith(query)));
  const options: SuggestionOption[] = names.map(([name]) => ({
    label: name,
    apply: insertAround(name + open, close),
  }));
  if (query === "" && blockIsEmpty) {
    options.unshift({ label: data.t("suggestions.noLanguage"), apply: insertAround(open, close) });
  }
  return options;
}

/** The shortest text that leads to exactly this file. */
function wikilinkTarget(path: string, data: SuggestionData): string {
  const stem = fileStem(path);
  return resolveWikilinkPath(stem, data.files, data.currentFilePath) === path
    ? stem
    : stripExtension(relativePath(path, data.workspaceRoot));
}

function noteOptions(query: string, data: SuggestionData): SuggestionOption[] {
  const rank = (path: string) => {
    const name = fileStem(path).toLowerCase();
    if (name.startsWith(query)) return 0;
    if (name.includes(query)) return 1;
    return relativePath(path, data.workspaceRoot).toLowerCase().includes(query) ? 2 : -1;
  };

  return data.files
    .filter((path) => path !== data.currentFilePath)
    .map((path) => ({ path, rank: rank(path) }))
    .filter((note) => note.rank >= 0)
    .sort((left, right) => left.rank - right.rank)
    .slice(0, MAX_NOTES)
    .map(({ path }) => ({
      label: fileStem(path),
      detail: displayFolder(path, data.workspaceRoot),
      apply: (view, completion, from, to) => {
        const closed = view.state.sliceDoc(to, to + 2) === "]]";
        insertAround(`${wikilinkTarget(path, data)}]]`)(view, completion, from, closed ? to + 2 : to);
      },
    }));
}

function tagOptions(typed: string, query: string, data: SuggestionData): SuggestionOption[] {
  const used = typed.split(",").slice(0, -1).map((tag) => tag.replace(/['"]/g, "").trim().toLowerCase());
  return data.tags
    .filter(({ tag }) => tag.startsWith(query) && !used.includes(tag))
    .map(({ tag, count }) => ({ label: tag, detail: String(count) }));
}

/**
 * Finds the suggestions for the text before the caret, or null. It answers only to a clear trigger,
 * so the list stays away in normal text and in code.
 */
export function findSuggestions(context: CompletionContext, data: SuggestionData): CompletionResult | null {
  const { state, pos } = context;
  const line = state.doc.lineAt(pos);
  const before = line.text.slice(0, pos - line.from);
  const nothingAfter = line.text.slice(pos - line.from).trim() === "";

  const result = (heading: string, typed: string, options: SuggestionOption[]): CompletionResult | null => {
    const section = data.t(`suggestions.${heading}`);
    return options.length === 0
      ? null
      : { from: pos - typed.length, options: options.map((option) => ({ ...option, section })), filter: false };
  };

  if (isInFrontMatter(state, line)) {
    const list = /^tags:\s*\[([^\]]*)$/i.exec(before);
    const query = /[^,\s]*$/.exec(list?.[1] ?? "")?.[0] ?? "";
    return list ? result("tags", query, tagOptions(list[1], query.toLowerCase(), data)) : null;
  }

  const fence = /^\s*```([\w+#-]*)$/.exec(before);
  const marker = /^\s*(#{1,3}|--?|\$\$?|\||`|:::?)$/.exec(before);
  const slash = /(^|\s)\/([\p{L}\d]*)$/u.exec(before);
  const note = /\[\[([^\][|#]*)$/.exec(before);
  const trigger = note?.[0] ?? slash?.[0].trimStart() ?? fence?.[0].trimStart() ?? marker?.[1];
  if (trigger === undefined || isInCode(state, pos - trigger.length, pos)) {
    return null;
  }

  if (note) {
    return result("notes", note[1], noteOptions(note[1].trim().toLowerCase(), data));
  }
  if (slash) {
    const atStart = before.trim() === `/${slash[2]}` && nothingAfter;
    const items = SYNTAX.filter(
      (item) => (atStart || item.inline) && matchesQuery(item, slash[2].toLowerCase(), data),
    );
    return result("syntax", `/${slash[2]}`, syntaxOptions(items, data));
  }
  if (!nothingAfter) {
    return null;
  }
  if (fence) {
    // Text right below means the block is there already, and only needs its language.
    const blockIsEmpty = line.number === state.doc.lines || state.doc.line(line.number + 1).text.trim() === "";
    return result("languages", fence[1], languageOptions(fence[1].toLowerCase(), blockIsEmpty, data));
  }
  if (marker) {
    const items = SYNTAX.filter((item) => item.syntax.startsWith(marker[1]));
    return result("syntax", marker[1], syntaxOptions(items, data));
  }
  return null;
}

/** A list at the caret with the syntax, notes, languages or tags that fit there. */
export function syntaxSuggestions(getData: () => SuggestionData): Extension {
  return [
    autocompletion({
      override: [(context) => findSuggestions(context, getData())],
      icons: false,
      addToOptions: [
        {
          position: 20,
          render: (completion) => {
            const { syntax } = completion as SuggestionOption;
            if (!syntax) {
              return null;
            }
            const element = document.createElement("code");
            element.className = "cm-suggestion-syntax";
            element.textContent = syntax;
            return element;
          },
        },
      ],
    }),
    // With the list closed this does nothing, and Tab works as before.
    keymap.of([{ key: "Tab", run: acceptCompletion }]),
  ];
}
