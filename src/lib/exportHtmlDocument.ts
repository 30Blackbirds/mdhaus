import colorPreviewStyles from "markdown-swatches/style.css?raw";
import colorSwatchStyles from "../styles/color-swatches.css?raw";
import exportHtmlStyles from "../styles/export-html.css?raw";
import vitePressStyles from "../styles/vitepress-content.css?raw";
import { parseFrontMatterDocument } from "./frontMatter";
import { renderMarkdown, type RenderMarkdownOptions } from "./markdown";
import { drawDiagramsForPaper } from "./mermaidRender";
import { MARKDOWN_CONTENT_CLASS } from "./printDocument";
import { escapeHtml } from "./sanitizeHtml";

export class ExportHtmlDocumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExportHtmlDocumentError";
  }
}

export function defaultHtmlExportPath(filePath: string | null): string {
  if (!filePath) {
    return "untitled.html";
  }

  const lastSlash = filePath.lastIndexOf("/");
  const lastDot = filePath.lastIndexOf(".");
  if (lastDot > lastSlash) {
    return `${filePath.slice(0, lastDot)}.html`;
  }

  return `${filePath}.html`;
}

export async function buildHtmlDocument(options: {
  title: string;
  markdown: string;
  lang?: string;
  workspaceFiles?: string[];
  currentFilePath?: string | null;
  site?: RenderMarkdownOptions["site"];
}): Promise<string> {
  if (options.markdown.trim().length === 0) {
    throw new ExportHtmlDocumentError("empty");
  }

  const rendered = await renderMarkdown(options.markdown, {
    workspaceFiles: options.workspaceFiles ?? [],
    currentFilePath: options.currentFilePath ?? null,
    site: options.site,
  });
  const bodyHtml = await drawDiagramsForPaper(rendered);
  const parsed = parseFrontMatterDocument(options.markdown);
  const pageTitle = parsed.fields.title.trim() || options.title;
  const lang = escapeHtml(options.lang ?? "en");
  const escapedTitle = escapeHtml(pageTitle);

  const colorStyles = bodyHtml.includes("--swatch") ? colorPreviewStyles + colorSwatchStyles : "";

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapedTitle}</title>
  <style>${exportHtmlStyles}${options.site ? vitePressStyles : ""}${colorStyles}</style>
</head>
<body>
  <main class="${MARKDOWN_CONTENT_CLASS}" lang="${lang}">
${bodyHtml}
  </main>
</body>
</html>
`;
}
