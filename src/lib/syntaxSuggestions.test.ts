import { describe, expect, it } from "vitest";
import { CompletionContext, type Completion } from "@codemirror/autocomplete";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import en from "../i18n/locales/en";
import { findSuggestions, type SuggestionData } from "./syntaxSuggestions";

const data: SuggestionData = {
  files: ["/band/README.md", "/band/ideas.md", "/band/album/README.md", "/band/album/black-rain.md", "/band/tour/rider.md"],
  tags: [
    { tag: "album", paths: [], count: 3 },
    { tag: "demo", paths: [], count: 1 },
  ],
  workspaceRoot: "/band",
  currentFilePath: "/band/ideas.md",
  t: (key) => en.suggestions[key.replace("suggestions.", "") as keyof typeof en.suggestions],
};

/** `¦` is the caret. */
function open(text: string) {
  const pos = text.indexOf("¦");
  const state = EditorState.create({
    doc: text.replace("¦", ""),
    selection: { anchor: pos },
    extensions: [markdown({ base: markdownLanguage })],
  });
  return { state, result: findSuggestions(new CompletionContext(state, pos, false), data) };
}

const labels = (text: string) => open(text).result?.options.map((option) => option.label) ?? null;

/** The text after a suggestion is chosen, with the caret. */
function choose(text: string, label: string, detail?: string) {
  const { state, result } = open(text);
  const option = result!.options.find(
    (candidate) => candidate.label === label && (!detail || candidate.detail === detail),
  )!;
  const view = new EditorView({ state });
  (option.apply as (view: EditorView, option: Completion, from: number, to: number) => void)(
    view,
    option,
    result!.from,
    state.selection.main.head,
  );
  const caret = view.state.selection.main.head;
  const after = view.state.doc.toString();
  view.destroy();
  return `${after.slice(0, caret)}¦${after.slice(caret)}`;
}

describe("when the list opens", () => {
  it.each([
    ["normal text", "The band plays¦"],
    ["a dash inside a line", "Sound check -¦"],
    ["a list that is already begun", "- ¦"],
    ["a finished divider", "---¦"],
    ["a path", "Look in /usr¦"],
    ["a slash between words", "km/¦"],
    ["a marker before other text", "#¦ Setlist"],
    ["a fenced code block", "```\n/¦\n```"],
    ["the end of a code block", "```\nriff()\n```¦"],
    ["inline code", "Use `a /¦` here"],
    ["front matter", "---\ntitle: /¦\n---"],
    ["a finished link", "[[rider]]¦"],
  ])("stays closed in %s", (_name, text) => {
    expect(labels(text)).toBeNull();
  });

  it("shows all syntax for a slash at the start of a line", () => {
    expect(labels("Intro\n\n/¦")).toHaveLength(18);
  });

  it("filters by what is typed after the slash", () => {
    expect(labels("/tab¦")).toEqual(["Table", "Color table"]);
    expect(labels("/color¦")).toEqual(["Color", "Color palette", "Color table"]);
    expect(labels("/code¦")).toEqual(["Inline code", "Code block"]);
  });

  it("shows only what fits inside a line for a slash in text", () => {
    expect(labels("Play it /¦")).toEqual(["Inline code", "Color", "Link", "Bold"]);
  });

  it("shows the syntax that starts with the character", () => {
    expect(labels("#¦")).toEqual(["Heading 1", "Heading 2", "Heading 3"]);
    expect(labels("-¦")).toEqual(["Bullet list", "Task", "Divider"]);
    expect(labels("|¦")).toEqual(["Table"]);
    expect(labels("$¦")).toEqual(["Formula"]);
    expect(labels("`¦")).toEqual(["Inline code", "Color", "Code block", "Mermaid diagram"]);
    expect(labels(":::¦")).toEqual(["Color palette", "Color table"]);
  });

  it("shows notes, first those whose name fits and then those in the folder", () => {
    expect(labels("See [[r¦")).toEqual(["README", "README", "rider", "black-rain"]);
    expect(labels("See [[album¦")).toEqual(["README", "black-rain"]);
  });

  it("starts the languages with a plain block, and knows short names", () => {
    expect(labels("```¦")?.[0]).toBe("No language");
    expect(labels("```ts¦")).toEqual(["typescript"]);
  });

  it("shows the tags that are not on the line already", () => {
    expect(labels("---\ntags: [¦]\n---")).toEqual(["album", "demo"]);
    expect(labels("---\ntags: [album, ¦]\n---")).toEqual(["demo"]);
  });
});

describe("what is inserted", () => {
  it("puts the caret where the writing goes on", () => {
    expect(choose("/tab¦", "Table")).toBe("| ¦ |  |\n| --- | --- |\n|  |  |");
    expect(choose("-¦", "Task")).toBe("- [ ] ¦");
    expect(choose("Lights in /col¦ now", "Color")).toBe("Lights in `#¦` now");
    expect(choose("/col¦", "Color palette")).toBe(":::colors\n#¦\n:::");
    expect(choose(":::¦", "Color table")).toContain("| #¦ |  |  |\n:::");
    expect(choose("Play it /b¦ now", "Bold")).toBe("Play it **¦** now");
  });

  it("closes a new code block, and keeps the indentation", () => {
    expect(choose("```¦", "No language")).toBe("```\n¦\n```");
    expect(choose("- Riff\n  ```py¦", "python")).toBe("- Riff\n  ```python\n  ¦\n  ```");
  });

  it("adds only the language to a block that has text", () => {
    expect(choose("```j¦\nriff()\n```", "javascript")).toBe("```javascript¦\nriff()\n```");
  });

  it("writes the folder only when the name alone leads to another note", () => {
    expect(choose("[[rid¦", "rider")).toBe("[[rider]]¦");
    expect(choose("[[rea¦]]", "README", "album")).toBe("[[album/README]]¦");
  });
});
