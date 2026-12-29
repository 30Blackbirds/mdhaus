import mermaid from "mermaid";

const BLOCKS = "pre[data-language='mermaid'] code, pre.mermaid code";

/** The colors of `export-html.css`. Paper is white, also when the app is dark. */
const PAPER = {
  darkMode: false,
  background: "#ffffff",
  primaryColor: "#ffffff",
  primaryBorderColor: "#5c5c6f",
  primaryTextColor: "#111118",
  secondaryColor: "#f4f4f8",
  tertiaryColor: "#f4f4f8",
  lineColor: "#5c5c6f",
  textColor: "#111118",
};

/** Mermaid needs the values of the app's colors, not the variables. */
function screenColors() {
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string) => styles.getPropertyValue(name).trim() || undefined;

  return {
    darkMode: document.documentElement.dataset.colorMode === "dark",
    background: token("--color-background"),
    primaryColor: token("--color-background"),
    primaryBorderColor: token("--color-border-strong"),
    primaryTextColor: token("--color-text"),
    secondaryColor: token("--color-surface-alt"),
    tertiaryColor: token("--color-surface"),
    lineColor: token("--color-text-secondary"),
    textColor: token("--color-text"),
  };
}

function configureMermaid(themeVariables: Record<string, unknown>, fontFamily: string) {
  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    securityLevel: "strict",
    fontFamily,
    themeVariables,
  });
}

async function draw(source: string): Promise<HTMLElement> {
  const { svg } = await mermaid.render(`mermaid-${Math.random().toString(36).slice(2, 10)}`, source);
  const diagram = document.createElement("div");
  diagram.className = "mermaid-diagram";
  diagram.dataset.mermaidRendered = "true";
  diagram.innerHTML = svg;
  return diagram;
}

/**
 * Draws the diagrams in a document that leaves the app: on paper or as a file.
 * One that cannot be drawn is left as code.
 */
export async function drawDiagramsForPaper(html: string): Promise<string> {
  const page = document.createElement("template");
  page.innerHTML = html;
  const blocks = page.content.querySelectorAll<HTMLElement>(BLOCKS);
  if (blocks.length === 0) {
    return html;
  }

  configureMermaid(PAPER, "system-ui, sans-serif");
  for (const code of blocks) {
    try {
      code.parentElement?.replaceWith(await draw(code.textContent?.trim() ?? ""));
    } catch {
      // The code is still there, so nothing is lost.
    }
  }

  return page.innerHTML;
}

export async function renderMermaidBlocks(container: HTMLElement): Promise<void> {
  configureMermaid(screenColors(), "var(--font-family-base, system-ui, sans-serif)");
  const blocks = container.querySelectorAll<HTMLElement>(BLOCKS);

  for (const code of blocks) {
    const pre = code.parentElement;
    if (!pre || pre.classList.contains("mermaid-diagram") || pre.classList.contains("mermaid-error")) {
      continue;
    }

    const source = code.textContent?.trim() ?? "";
    if (source.length === 0) {
      continue;
    }

    try {
      pre.replaceWith(await draw(source));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const errorBlock = document.createElement("pre");
      errorBlock.className = "mermaid-error";
      errorBlock.textContent = `Mermaid error: ${message}\n\n${source}`;
      pre.replaceWith(errorBlock);
    }
  }
}
