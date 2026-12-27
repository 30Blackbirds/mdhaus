import type { MarkedExtension, Token, TokenizerAndRendererExtension, Tokens } from "marked";
import { escapeHtml } from "../sanitizeHtml";

const BOXES: Record<string, string> = {
  tip: "TIP",
  info: "INFO",
  warning: "WARNING",
  danger: "DANGER",
  details: "Details",
  note: "NOTE",
  important: "IMPORTANT",
  caution: "CAUTION",
};
const PLAIN_CONTAINERS = new Set(["raw", "v-pre"]);
const CODE_GROUP = "code-group";

const COMPONENT_NAME = "(?:[A-Z][\\w.]*|[a-z][a-z0-9]*(?:-[a-z0-9]+)+)";
const ATTRIBUTES = `(?:\\s(?:"[^"]*"|'[^']*'|[^>"'])*?)?`;
const OPENING_TAG = new RegExp(`^<(${COMPONENT_NAME})(${ATTRIBUTES})(/?)>`);
const ANY_TAG = new RegExp(`<(/?)(${COMPONENT_NAME})(${ATTRIBUTES})/?>`, "g");

interface ContainerToken extends Tokens.Generic {
  kind: string;
  title: string;
  tokens: Token[];
}

interface ComponentToken extends Tokens.Generic {
  name: string;
  attributes: string;
  tokens: Token[];
}

/** Radio buttons with one name belong together in the whole window, so every group gets its own. */
let groupCount = 0;

const chip = (name: string) => `<span class="docs-component__name">${escapeHtml(name)}</span>`;

/** Where a line that matches begins, for text that stands right above it. */
function lineStart(source: string, line: RegExp): number | undefined {
  const index = source.search(line);
  return index === -1 ? undefined : index + 1;
}

const CONTAINER_LINE = /\n(?::{3,}[ \t]*[\w-]| {0,3}> ?\[!)/;
const COMPONENT_LINE = new RegExp(`\\n {0,3}<${COMPONENT_NAME}[\\s/>]`);

/** Lines up to the closing `:::`. Fences are skipped, since they may show `:::` as text. */
function readContainer(source: string, markerLength: number): { raw: string; body: string } {
  const lines = source.split("\n");
  let fence: string | null = null;
  for (let index = 1; index < lines.length; index++) {
    const line = lines[index]!;
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (marker?.startsWith(fence) && line.trim() === marker) {
        fence = null;
      }
      continue;
    }
    if (marker) {
      fence = marker;
      continue;
    }
    const closing = /^(:{3,})\s*$/.exec(line)?.[1];
    if (closing && closing.length >= markerLength) {
      return { raw: lines.slice(0, index + 1).join("\n"), body: lines.slice(1, index).join("\n") };
    }
  }
  return { raw: source, body: lines.slice(1).join("\n") };
}

function dedent(text: string): string {
  const lines = text.split("\n");
  const indents = lines.filter((line) => line.trim() !== "").map((line) => line.search(/\S/));
  const shared = Math.min(...indents);
  return Number.isFinite(shared) ? lines.map((line) => line.slice(shared)).join("\n") : "";
}

/** Where the element that starts the source ends, and what is inside it. */
function readElement(source: string, name: string, bodyStart: number): { end: number; body: string } | null {
  const tag = new RegExp(`<(/?)${name.replace(/\./g, "\\.")}(?![\\w.-])${ATTRIBUTES}(/?)>`, "g");
  tag.lastIndex = bodyStart;
  let depth = 1;
  for (let match = tag.exec(source); match; match = tag.exec(source)) {
    if (match[1]) {
      depth -= 1;
    } else if (!match[2]) {
      depth += 1;
    }
    if (depth === 0) {
      return { end: tag.lastIndex, body: source.slice(bodyStart, match.index) };
    }
  }
  return null;
}

const container: TokenizerAndRendererExtension = {
  name: "docsContainer",
  level: "block",
  childTokens: ["tokens"],
  start: (source) => lineStart(source, CONTAINER_LINE),
  tokenizer(source) {
    const alert = /^ {0,3}> ?\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(.*)(?:\n|$)((?: {0,3}>.*(?:\n|$))*)/i.exec(source);
    if (alert) {
      const [raw, kind = "", title = "", quoted = ""] = alert;
      const body = quoted.replace(/^ {0,3}> ?/gm, "");
      return box(raw, kind.toLowerCase(), title, this.lexer.blockTokens(body, []));
    }

    const opening = /^(:{3,})[ \t]*([\w-]+)[ \t]*(.*)(?:\n|$)/.exec(source);
    const kind = opening?.[2] ?? "";
    if (!opening || !(kind in BOXES || PLAIN_CONTAINERS.has(kind) || kind === CODE_GROUP)) {
      return undefined;
    }
    const { raw, body } = readContainer(source, opening[1]!.length);
    const title = opening[3]!.replace(/\{[^}]*\}/g, "");
    return box(raw, kind, title, this.lexer.blockTokens(body, []));
  },
  renderer(token) {
    const { kind, title, tokens } = token as ContainerToken;
    if (kind === CODE_GROUP) {
      return renderCodeGroup(tokens, (code) => this.parser.parse([code]));
    }
    const body = this.parser.parse(tokens);
    if (PLAIN_CONTAINERS.has(kind)) {
      return body;
    }
    const label = escapeHtml(title.trim() || BOXES[kind]!);
    return kind === "details"
      ? `<details class="docs-box docs-box--details"><summary class="docs-box__title">${label}</summary>${body}</details>`
      : `<div class="docs-box docs-box--${kind}"><p class="docs-box__title">${label}</p>${body}</div>`;
  },
};

function box(raw: string, kind: string, title: string, tokens: Token[]): ContainerToken {
  return { type: "docsContainer", raw, kind, title, tokens };
}

/** Tabs without a script: each tab is a radio button, and the style sheet shows the block after it. */
function renderCodeGroup(tokens: Token[], render: (code: Token) => string): string {
  groupCount += 1;
  const blocks = tokens.filter((token) => token.type === "code");
  const tabs = blocks.map((token, index) => {
    const { title, lang } = token as Tokens.Code & { title?: string };
    const checked = index === 0 ? " checked" : "";
    return `<label class="docs-tabs__tab"><input type="radio" name="docs-tabs-${groupCount}"${checked} />${escapeHtml(title || lang || String(index + 1))}</label>${render(token)}`;
  });
  return `<div class="docs-tabs">${tabs.join("")}</div>`;
}

const component: TokenizerAndRendererExtension = {
  name: "docsComponent",
  level: "block",
  childTokens: ["tokens"],
  start: (source) => lineStart(source, COMPONENT_LINE),
  tokenizer(source) {
    const indent = /^ {0,3}/.exec(source)![0].length;
    const opening = OPENING_TAG.exec(source.slice(indent));
    if (!opening) {
      return undefined;
    }
    const [tag, name = "", attributes = "", selfClosing] = opening;
    const start = indent + tag.length;
    const element = selfClosing ? { end: start, body: "" } : readElement(source, name, start);
    const rest = element && /^[ \t]*(?:\n+|$)/.exec(source.slice(element.end));
    // Text after the element on the same line means that it is part of a sentence.
    if (!element || !rest) {
      return undefined;
    }
    const token: ComponentToken = {
      type: "docsComponent",
      raw: source.slice(0, element.end + rest[0].length),
      name,
      attributes: dedent(attributes.replace(/^\s*\n/, "")).trim(),
      tokens: this.lexer.blockTokens(dedent(element.body), []),
    };
    return token;
  },
  renderer(token) {
    const { name, attributes, tokens } = token as ComponentToken;
    const code = attributes ? `<code class="docs-component__attributes">${escapeHtml(attributes)}</code>` : "";
    const body = tokens.length > 0 ? `<div class="docs-component__body">${this.parser.parse(tokens)}</div>` : "";
    return `<div class="docs-component"><div class="docs-component__head">${chip(name)}${code}</div>${body}</div>`;
  },
};

const inlineComponent: TokenizerAndRendererExtension = {
  name: "docsInlineComponent",
  level: "inline",
  start: (source) => new RegExp(`</?${COMPONENT_NAME}[\\s/>]`).exec(source)?.index,
  tokenizer(source) {
    const match = new RegExp(`^${ANY_TAG.source}`).exec(source);
    return match ? { type: "docsInlineComponent", raw: match[0], name: match[1] ? "" : match[2]! } : undefined;
  },
  renderer: (token) => (token.name ? chip(token.name) : ""),
};

/** Splits "ts:line-numbers {1,3} [Vue 3]" into the language and the title of the tab. */
function readFenceInfo(info: string): { lang: string; title: string } {
  return {
    lang: /^[^\s:{[]*/.exec(info)![0],
    title: /\[([^\]]+)\]/.exec(info)?.[1] ?? "",
  };
}

/** What VitePress adds to markdown: boxes, code tabs, alerts and Vue components. */
export const vitePressSyntax: MarkedExtension = {
  extensions: [container, component, inlineComponent],
  walkTokens(token) {
    if (token.type === "code" && token.lang) {
      Object.assign(token, readFenceInfo(token.lang));
    } else if (token.type === "html") {
      // Components inside plain HTML; the browser would drop the tags without a trace.
      token.text = token.text.replace(ANY_TAG, (_match: string, closing: string, name: string) =>
        closing ? "" : chip(name),
      );
    }
  },
};
