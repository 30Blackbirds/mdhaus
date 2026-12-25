import { relativePath } from "./paths";

/** Apps a file or selection can be sent to. The ids match the allow-list in `ai_apps.rs`. */
export const AI_APPS = [
  { id: "claude", name: "Claude Desktop" },
  { id: "claude-code", name: "Claude Code" },
  { id: "chatgpt", name: "ChatGPT" },
  { id: "cursor", name: "Cursor" },
  { id: "other", name: null },
] as const;

export type AiAppId = (typeof AI_APPS)[number]["id"];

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

/** `@notes/a.md#L19-23`, the form Claude and Cursor understand. */
export function fileReference(
  filePath: string,
  workspaceRoot: string | null,
  lines: LineRange | null = null,
): string {
  const reference = `@${relativePath(filePath, workspaceRoot)}`;
  if (!lines) {
    return reference;
  }
  return lines.from === lines.to
    ? `${reference}#L${lines.from}`
    : `${reference}#L${lines.from}-${lines.to}`;
}
