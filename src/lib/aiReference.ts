import { relativePath } from "./paths";

/**
 * What an AI can do with a file:
 * - `chat` only sees what is pasted, so it gets the text itself
 * - `folder` is a program that opens files, and gets a reference
 * - `terminal` runs in the folder, and gets a reference
 * - `browser` is any chat on the web: it gets the text, and there is no program to open
 */
export type AiKind = "chat" | "folder" | "terminal" | "browser";

/** How a program writes a reference: `@a.md#L1-2`, `@a.md lines 1-2` or `a.md lines 1-2`. */
type ReferenceStyle = "anchor" | "at" | "plain";

export interface AiApp {
  id: string;
  /** Null when the name is a text in the app, or the program is picked by the user. */
  name: string | null;
  kind: AiKind;
  style: ReferenceStyle;
}

/** In alphabetical order. The ids match the allow-list in `ai_apps.rs`. */
export const AI_APPS = [
  { id: "chatgpt", name: "ChatGPT", kind: "chat", style: "plain" },
  { id: "claude-code", name: "Claude Code", kind: "terminal", style: "anchor" },
  { id: "claude", name: "Claude Desktop", kind: "chat", style: "anchor" },
  { id: "codex", name: "Codex", kind: "terminal", style: "at" },
  { id: "cursor", name: "Cursor", kind: "folder", style: "anchor" },
  { id: "gemini", name: "Gemini", kind: "chat", style: "plain" },
  { id: "gemini-cli", name: "Gemini CLI", kind: "terminal", style: "at" },
  { id: "kiro", name: "Kiro", kind: "folder", style: "plain" },
  { id: "lm-studio", name: "LM Studio", kind: "chat", style: "plain" },
  { id: "mistral-vibe", name: "Mistral Vibe", kind: "terminal", style: "at" },
  { id: "ollama", name: "Ollama", kind: "chat", style: "plain" },
  { id: "opencode", name: "opencode", kind: "terminal", style: "at" },
  { id: "vscode", name: "Visual Studio Code", kind: "folder", style: "plain" },
  { id: "browser", name: null, kind: "browser", style: "plain" },
  { id: "other", name: null, kind: "folder", style: "plain" },
] as const satisfies readonly AiApp[];

export type AiAppId = (typeof AI_APPS)[number]["id"];

export function findAiApp(id: AiAppId | null): AiApp | null {
  return AI_APPS.find((app) => app.id === id) ?? null;
}

/** An AI that cannot read the folder gets the text instead of a reference. */
export function takesText(app: AiApp | null): boolean {
  return app?.kind === "chat" || app?.kind === "browser";
}

export const AI_MODES = ["copy", "open"] as const;
export type AiMode = (typeof AI_MODES)[number];

export interface LineRange {
  from: number;
  to: number;
}

export function isAiAppId(value: unknown): value is AiAppId {
  return AI_APPS.some((app) => app.id === value);
}

export function isAiMode(value: unknown): value is AiMode {
  return AI_MODES.some((mode) => mode === value);
}

function lineWords({ from, to }: LineRange): string {
  return from === to ? `line ${from}` : `lines ${from}-${to}`;
}

/** Where to find the text, in the form the AI understands. In English, as it is read by a program. */
export function fileReference(
  filePath: string,
  workspaceRoot: string | null,
  lines: LineRange | null = null,
  style: ReferenceStyle = "plain",
): string {
  const path = relativePath(filePath, workspaceRoot);
  const reference = style === "plain" ? path : `@${path}`;
  if (!lines) {
    return reference;
  }
  if (style !== "anchor") {
    return `${reference} ${lineWords(lines)}`;
  }
  return `${reference}#L${lines.from}${lines.from === lines.to ? "" : `-${lines.to}`}`;
}

/** The text itself, with its place on top, for an AI that cannot read the folder. */
export function fileText(
  filePath: string,
  workspaceRoot: string | null,
  source: string,
  lines: LineRange | null = null,
): string {
  const text = lines ? source.split("\n").slice(lines.from - 1, lines.to).join("\n") : source;
  return `${fileReference(filePath, workspaceRoot, lines)}:\n\n${text}`;
}
