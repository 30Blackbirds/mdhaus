import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { DEFAULT_EDITOR_FONT_SIZE } from "../types/editorFontSize";

/** CodeMirror theme synced with Grundtone design tokens. */
export function createEditorTheme(fontSizePx = DEFAULT_EDITOR_FONT_SIZE): Extension {
  return EditorView.theme({
    "&": {
      height: "100%",
      fontSize: `${fontSizePx}px`,
      fontFamily: "var(--font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace)",
      color: "var(--color-text, #111118)",
      backgroundColor: "var(--color-background)",
    },
    ".cm-scroller": {
      height: "100%",
      overflow: "auto",
      fontFamily: "inherit",
      lineHeight: "1.65",
    },
    ".cm-content": {
      maxWidth: "860px",
      margin: "0 auto",
      padding: "20px 28px 20px 12px",
      minHeight: "100%",
      caretColor: "var(--color-primary, #5b4cdb)",
    },
    ".cm-line": {
      color: "var(--color-text, #111118)",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "var(--color-primary, #5b4cdb)",
    },
    ".cm-selectionBackground, &.cm-focused .cm-selectionBackground, .cm-content ::selection": {
      backgroundColor: "color-mix(in srgb, var(--selected) 45%, transparent) !important",
    },
    ".cm-gutters": {
      color: "var(--color-text-secondary, #5c5c6f)",
      backgroundColor: "var(--color-background)",
      border: "none",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "transparent",
      color: "var(--color-text, #111118)",
    },
    ".cm-activeLine": {
      backgroundColor: "color-mix(in srgb, var(--color-primary, #5b4cdb) 8%, var(--color-background))",
    },
    ".cm-heading": {
      color: "var(--color-text, #111118)",
      fontWeight: "700",
    },
    ".cm-strong": {
      fontWeight: "700",
    },
    ".cm-link": {
      color: "var(--color-primary, #5b4cdb)",
    },
    ".cm-url": {
      color: "var(--color-text-secondary, #5c5c6f)",
    },
    ".cm-quote": {
      color: "var(--color-text-secondary, #5c5c6f)",
      fontStyle: "italic",
    },
    ".cm-comment": {
      color: "var(--color-text-secondary)",
    },
    ".cm-monospace": {
      fontFamily: "inherit",
      backgroundColor: "var(--color-surface-alt, #f4f4f8)",
      borderRadius: "4px",
    },
    ".cm-tooltip.cm-tooltip-autocomplete": {
      overflow: "hidden",
      border: "1px solid var(--color-border-strong)",
      borderRadius: "var(--radius-md)",
      backgroundColor: "var(--color-background)",
      color: "var(--color-text)",
      boxShadow: "var(--shadow-hard)",
      fontSize: "13px",
      "&::after": {
        content: "var(--suggestion-help)",
        display: "block",
        padding: "6px 12px",
        borderTop: "1px solid var(--color-border-medium)",
        color: "var(--color-text-secondary)",
        fontFamily: "var(--font-family-base)",
        fontSize: "12px",
        whiteSpace: "pre",
      },
      "& > ul": {
        minWidth: "280px",
        maxHeight: "260px",
        padding: "4px",
        fontFamily: "var(--font-family-base)",
      },
      "& > ul > completion-section": {
        padding: "4px 8px",
        border: "none",
        opacity: "1",
        color: "var(--color-text-secondary)",
        fontSize: "12px",
      },
      "& > ul > li": {
        display: "flex",
        alignItems: "baseline",
        gap: "12px",
        padding: "4px 8px",
        borderRadius: "var(--radius-sm)",
        lineHeight: "1.5",
      },
      "& > ul > li[aria-selected]": {
        backgroundColor: "var(--selected)",
        color: "#1b1a2e",
      },
      "& > ul > li[aria-selected] :is(.cm-suggestion-syntax, .cm-completionDetail)": {
        color: "inherit",
      },
    },
    ".cm-suggestion-syntax": {
      flex: "none",
      width: "84px",
      color: "var(--color-text-secondary)",
      fontFamily: "var(--font-family-mono)",
    },
    ".cm-completionDetail": {
      marginLeft: "auto",
      color: "var(--color-text-secondary)",
      fontStyle: "normal",
      fontSize: "12px",
    },
  });
}
