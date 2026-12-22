import DOMPurify from "dompurify";

/**
 * Tags removed from rendered markdown on top of DOMPurify's defaults.
 * Forms and style blocks have no place in a document preview.
 */
const FORBID_TAGS = ["style", "form", "button", "textarea", "select", "option"];

/**
 * Cleans HTML produced from markdown before it reaches the DOM.
 * Scripts, event handlers and script URLs are removed; markup the preview
 * relies on (classes, ids, data attributes, KaTeX MathML, task checkboxes) is kept.
 */
export function sanitizeHtml(html: string): string {
  DOMPurify.addHook("uponSanitizeAttribute", keepHeadingAnchorIds);
  try {
    return DOMPurify.sanitize(html, {
      FORBID_TAGS,
      ALLOW_DATA_ATTR: true,
    });
  } finally {
    DOMPurify.removeHook("uponSanitizeAttribute", keepHeadingAnchorIds);
  }
}

const ANCHOR_ID_PATTERN = /^[\p{L}\p{N}_-]+$/u;
const HEADING_TAGS = new Set(["H1", "H2", "H3", "H4", "H5", "H6"]);

/**
 * DOMPurify drops ids that share a name with a DOM property ("location", "title" ...)
 * to stop DOM clobbering. Heading slugs hit that often, and the outline links to them,
 * so slug-shaped ids are kept on headings and section anchors only.
 */
function keepHeadingAnchorIds(
  node: Element,
  data: { attrName: string; attrValue: string; forceKeepAttr?: boolean },
): void {
  if (data.attrName !== "id" || !ANCHOR_ID_PATTERN.test(data.attrValue)) {
    return;
  }
  if (HEADING_TAGS.has(node.nodeName) || node.classList.contains("markdown-section-anchor")) {
    data.forceKeepAttr = true;
  }
}

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Escapes text for use in HTML element content or a quoted attribute value. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}
