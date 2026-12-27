import type { SyntaxNode, Tree } from "@lezer/common";

export interface SidebarEntry {
  text: string;
  /** Link as the site has it, with `base` in front; null for a group without a page. */
  link: string | null;
  collapsed: boolean;
  items: SidebarEntry[];
}

export interface SidebarSection {
  /** The path the section belongs to, such as `/guide/`; `/` when the site has one sidebar. */
  path: string;
  entries: SidebarEntry[];
}

export interface VitePressConfig {
  srcDir: string;
  math: boolean;
  /** Null when the config has no sidebar, "unreadable" when it is made by code we do not run. */
  sidebar: SidebarSection[] | "unreadable" | null;
}

type Values = { [key: string]: Value };
type Value = string | number | boolean | null | undefined | Value[] | Values;

const MAX_DEPTH = 60;
const ESCAPES: Record<string, string> = { n: "\n", t: "\t", r: "\r" };

function unquote(source: string): string {
  return source
    .slice(1, -1)
    .replace(/\\(?:u([0-9a-fA-F]{4})|(\r?\n)|([\s\S]))/g, (_match, code, newline, char) => {
      if (code) {
        return String.fromCharCode(Number.parseInt(code, 16));
      }
      return newline ? "" : (ESCAPES[char] ?? char);
    });
}

function childNodes(node: SyntaxNode): SyntaxNode[] {
  const nodes: SyntaxNode[] = [];
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (/^\w/.test(child.name) && !child.name.endsWith("Comment")) {
      nodes.push(child);
    }
  }
  return nodes;
}

const isValues = (value: Value): value is Values =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Reads the values written in a JavaScript or TypeScript file without running it.
 * What only code can tell is `undefined`.
 */
class LiteralReader {
  private readonly declarations = new Map<string, SyntaxNode>();
  private exported: SyntaxNode | null = null;

  constructor(
    private readonly source: string,
    tree: Tree,
  ) {
    for (const node of childNodes(tree.topNode)) {
      this.addStatement(node);
    }
  }

  defaultExport(): Value {
    return this.exported ? this.read(this.exported) : undefined;
  }

  private text(node: SyntaxNode): string {
    return this.source.slice(node.from, node.to);
  }

  private addStatement(node: SyntaxNode) {
    const children = childNodes(node);
    if (node.name === "ExportDeclaration") {
      if (children.some((child) => child.name === "default")) {
        this.exported = children[children.length - 1] ?? null;
      } else {
        children.forEach((child) => this.addStatement(child));
      }
      return;
    }
    if (node.name === "FunctionDeclaration") {
      const name = children.find((child) => child.name === "VariableDefinition");
      if (name) {
        this.declarations.set(this.text(name), node);
      }
      return;
    }
    if (node.name === "VariableDeclaration") {
      children.forEach((child, index) => {
        if (child.name !== "Equals") {
          return;
        }
        const name = children.slice(0, index).reverse().find((item) => item.name === "VariableDefinition");
        const value = children[index + 1];
        if (name && value) {
          this.declarations.set(this.text(name), value);
        }
      });
    }
  }

  private read(node: SyntaxNode, depth = 0): Value {
    if (depth > MAX_DEPTH) {
      return undefined;
    }
    const children = childNodes(node);
    switch (node.name) {
      case "String":
        return unquote(this.text(node));
      case "TemplateString":
        return children.some((child) => child.name === "Interpolation") ? undefined : unquote(this.text(node));
      case "Number":
        return Number(this.text(node));
      case "BooleanLiteral":
        return this.text(node) === "true";
      case "null":
        return null;
      case "VariableName": {
        const declaration = this.declarations.get(this.text(node));
        return declaration && declaration.name !== "FunctionDeclaration"
          ? this.read(declaration, depth + 1)
          : undefined;
      }
      // `value as const` and `value satisfies Type`
      case "BinaryExpression":
        return children[1]?.name === "as" || children[1]?.name === "satisfies"
          ? this.read(children[0]!, depth + 1)
          : undefined;
      case "ParenthesizedExpression":
        return children[0] ? this.read(children[0], depth + 1) : undefined;
      case "ArrayExpression":
        return this.readArray(children, depth);
      case "ObjectExpression":
        return this.readObject(children, depth);
      case "CallExpression":
        return this.readCall(children, depth);
      case "ArrowFunction":
      case "FunctionDeclaration":
        return this.readFunction(children, depth);
      default:
        return undefined;
    }
  }

  private readArray(children: SyntaxNode[], depth: number): Value[] {
    const values: Value[] = [];
    children.forEach((child, index) => {
      if (child.name === "Spread") {
        return;
      }
      const value = this.read(child, depth + 1);
      if (children[index - 1]?.name === "Spread") {
        values.push(...(Array.isArray(value) ? value : [undefined]));
      } else {
        values.push(value);
      }
    });
    return values;
  }

  private readObject(properties: SyntaxNode[], depth: number): Values {
    const values: Values = Object.create(null);
    for (const property of properties) {
      const [key, value] = childNodes(property);
      if (!key) {
        continue;
      }
      if (key.name === "Spread") {
        const spread = value ? this.read(value, depth + 1) : undefined;
        if (isValues(spread)) {
          Object.assign(values, spread);
        }
        continue;
      }
      const name = key.name === "String" ? unquote(this.text(key)) : this.text(key);
      if (value) {
        values[name] = this.read(value, depth + 1);
      } else {
        const declaration = this.declarations.get(name);
        values[name] = declaration ? this.read(declaration, depth + 1) : undefined;
      }
    }
    return values;
  }

  /** A function in the same file, or a wrapper such as `defineConfig` around the values. */
  private readCall([callee, args]: SyntaxNode[], depth: number): Value {
    const declaration = callee?.name === "VariableName" && this.declarations.get(this.text(callee));
    if (declaration) {
      return this.read(declaration, depth + 1);
    }
    const first = args && childNodes(args)[0];
    return first ? this.read(first, depth + 1) : undefined;
  }

  private readFunction(children: SyntaxNode[], depth: number): Value {
    const body = children[children.length - 1];
    if (body?.name !== "Block") {
      return body ? this.read(body, depth + 1) : undefined;
    }
    const returned = childNodes(body).find((child) => child.name === "ReturnStatement");
    const value = returned && childNodes(returned).find((child) => child.name !== "return");
    return value ? this.read(value, depth + 1) : undefined;
  }
}

function withBase(link: string, base: string): string {
  return /^[a-z][\w+.-]*:/i.test(link) || base === "" ? link : `${base}${link.replace(/^\//, "")}`;
}

function toEntries(items: Value, base: string): SidebarEntry[] {
  if (!Array.isArray(items)) {
    return [];
  }
  return items.filter(isValues).flatMap((item) => {
    const itemBase = typeof item.base === "string" ? item.base : base;
    const entries = toEntries(item.items, itemBase);
    const link = typeof item.link === "string" ? withBase(item.link, itemBase) : null;
    if (link === null && entries.length === 0) {
      return [];
    }
    const text = typeof item.text === "string" ? item.text.replace(/<[^>]*>/g, "").trim() : "";
    return [{ text: text || link || "…", link, collapsed: item.collapsed === true, items: entries }];
  });
}

function toSidebar(sidebar: Value): SidebarSection[] {
  const sections = isValues(sidebar)
    ? Object.entries(sidebar).map(([path, value]) =>
        isValues(value)
          ? { path, entries: toEntries(value.items, typeof value.base === "string" ? value.base : "") }
          : { path, entries: toEntries(value, "") },
      )
    : [{ path: "/", entries: toEntries(sidebar, "") }];
  return sections.filter(({ entries }) => entries.length > 0);
}

/** Reads what mdHaus uses from a VitePress config. The code in the config is never run. */
export async function readVitePressConfig(source: string): Promise<VitePressConfig> {
  const { parser } = await import("@lezer/javascript");
  const reader = new LiteralReader(source, parser.configure({ dialect: "ts" }).parse(source));
  const exported = reader.defaultExport();
  const config = isValues(exported) ? exported : {};
  const theme = isValues(config.themeConfig) ? config.themeConfig : {};
  const markdown = isValues(config.markdown) ? config.markdown : {};

  let sidebar: VitePressConfig["sidebar"] = null;
  if (!isValues(exported) || "sidebar" in theme) {
    const sections = toSidebar(theme.sidebar);
    sidebar = sections.length > 0 ? sections : "unreadable";
  }
  return {
    srcDir: typeof config.srcDir === "string" ? config.srcDir : ".",
    math: markdown.math === true,
    sidebar,
  };
}
