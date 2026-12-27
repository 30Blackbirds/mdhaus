import { Marked, Renderer } from "marked";
import { colorPreviewExtension } from "vitepress-plugin-color-preview/marked";
import {
  buildDocumentOutline,
  injectSectionAnchors,
  slugifyHeading,
  splitHeadingId,
  stripYamlFrontMatter,
} from "./headings";
import { renderMathInMarkdown } from "./katexMath";
import { escapeHtml, sanitizeHtml } from "./sanitizeHtml";
import { vitePressSyntax } from "./vitepress/syntax";
import { replaceWikilinks, type WikilinkRenderContext } from "./wikilinks";

const HEADING_SIZES = ["", "3xl", "2xl", "xl", "lg", "base", "sm"];
const headingSlugCounts = new Map<string, number>();

function nextHeadingId(plain: string): string {
  const base = slugifyHeading(plain);
  const count = headingSlugCounts.get(base) ?? 0;
  headingSlugCounts.set(base, count + 1);
  return count === 0 ? base : `${base}-${count}`;
}

const renderer = new Renderer();
let atxOutlineIndex = 0;
let atxOutlineIds: string[] = [];

renderer.heading = ({ tokens, depth }) => {
  const { text } = splitHeadingId(renderer.parser.parseInline(tokens));
  const plain = text.replace(/<[^>]+>/g, "");
  const id = atxOutlineIds[atxOutlineIndex] ?? nextHeadingId(plain);
  atxOutlineIndex += 1;
  const size = HEADING_SIZES[depth] ?? "base";
  return `<h${depth} id="${id}" class="font-heading text-${size} font-bold mt-6 mb-3">${text}</h${depth}>`;
};

renderer.paragraph = ({ tokens }) =>
  `<p class="font-base text-base leading-relaxed mb-3">${renderer.parser.parseInline(tokens)}</p>`;

renderer.list = ({ items, ordered, start }) => {
  const tag = ordered ? "ol" : "ul";
  const hasTasks = items.some((item) => item.task);
  const taskClass = hasTasks ? " contains-task-list" : "";
  const body = items.map((item) => renderer.listitem(item)).join("");
  const startAttr = ordered && start !== 1 ? ` start="${start}"` : "";
  return `<${tag}${startAttr} class="font-base text-base leading-relaxed pl-6 mb-3${taskClass}">${body}</${tag}>`;
};

renderer.listitem = (item) => {
  let itemBody = "";

  if (item.task) {
    const checkbox = renderer.checkbox({ checked: !!item.checked });

    if (item.loose) {
      const firstToken = item.tokens[0];
      if (firstToken?.type === "paragraph") {
        firstToken.text = `${checkbox} ${firstToken.text}`;
        const nestedText = firstToken.tokens?.[0];
        if (nestedText?.type === "text") {
          nestedText.text = `${checkbox} ${nestedText.text}`;
          nestedText.escaped = true;
        }
      } else {
        item.tokens.unshift({
          type: "text",
          raw: `${checkbox} `,
          text: `${checkbox} `,
          escaped: true,
        });
      }
    } else {
      itemBody += `${checkbox} `;
    }
  }

  itemBody += renderer.parser.parse(item.tokens, !!item.loose);
  const taskClass = item.task ? " task-list-item" : "";
  return `<li class="mb-1${taskClass}">${itemBody}</li>`;
};

renderer.checkbox = ({ checked }) =>
  `<input type="checkbox" class="task-list-checkbox" disabled${checked ? " checked" : ""} />`;

renderer.codespan = ({ text }) =>
  `<code class="font-mono text-sm bg-surface rounded-sm px-1">${escapeHtml(text)}</code>`;

renderer.code = ({ text, lang, escaped }) => {
  const language = lang ? ` data-language="${escapeHtml(lang)}"` : "";
  const mermaidClass = lang === "mermaid" ? " mermaid" : "";
  const body = escaped ? text : escapeHtml(text);
  return `<pre class="font-mono text-sm bg-surface border rounded-md p-4 overflow-x-auto mb-4${mermaidClass}"${language}><code>${body}</code></pre>`;
};

renderer.blockquote = ({ tokens }) =>
  `<blockquote class="border-l-4 border-primary pl-4 italic text-secondary mb-4">${renderer.parser.parse(tokens)}</blockquote>`;

renderer.link = ({ href, tokens }) =>
  `<a href="${escapeHtml(href)}" class="text-primary underline">${renderer.parser.parseInline(tokens)}</a>`;

renderer.hr = () => `<hr class="my-6 border-t" />`;

renderer.table = ({ header, rows }) => {
  const headCells = header.map((cell) => renderer.tablecell(cell)).join("");
  const head = renderer.tablerow({ text: headCells });
  const body = rows
    .map((row) => {
      const cells = row.map((cell) => renderer.tablecell(cell)).join("");
      return renderer.tablerow({ text: cells });
    })
    .join("");

  return `<div class="table-wrapper overflow-x-auto mb-4"><table class="markdown-table w-full border-collapse text-sm"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
};

renderer.tablerow = ({ text }) => `<tr>${text}</tr>`;

renderer.tablecell = (token) => {
  const content = renderer.parser.parseInline(token.tokens);
  const tag = token.header ? "th" : "td";
  const align = token.align ? ` align="${token.align}"` : "";
  const cellClass = token.header ? "markdown-table__head" : "markdown-table__cell";

  return `<${tag}${align} class="${cellClass}">${content}</${tag}>`;
};

const plain = new Marked().setOptions({ gfm: true, breaks: true, renderer }).use(colorPreviewExtension());
// A website keeps the lines of a paragraph together.
const site = new Marked().setOptions({ gfm: true, breaks: false, renderer }).use(vitePressSyntax, colorPreviewExtension());

export interface RenderMarkdownOptions extends WikilinkRenderContext {
  /** Set for a page of a VitePress site, which is shown as the site shows it. */
  site?: { math: boolean } | null;
}

export async function renderMarkdown(
  markdown: string,
  options: RenderMarkdownOptions = { workspaceFiles: [], currentFilePath: null },
): Promise<string> {
  const outline = buildDocumentOutline(markdown);
  const yamlTitle = outline.find((entry) => entry.kind === "yaml-title");
  const { body } = stripYamlFrontMatter(markdown);
  let preparedBody = injectSectionAnchors(body, outline);
  if (!options.site) {
    preparedBody = replaceWikilinks(preparedBody, options);
  }
  if (!options.site || options.site.math) {
    preparedBody = renderMathInMarkdown(preparedBody);
  }

  if (yamlTitle) {
    preparedBody = `<div id="${yamlTitle.id}" class="markdown-section-anchor"></div>\n\n${preparedBody}`;
  }

  headingSlugCounts.clear();
  atxOutlineIds = outline.filter((entry) => entry.kind === "atx").map((entry) => entry.id);
  atxOutlineIndex = 0;

  return sanitizeHtml(await (options.site ? site : plain).parse(preparedBody));
}
