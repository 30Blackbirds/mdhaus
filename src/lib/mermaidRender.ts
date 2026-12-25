import mermaid from "mermaid";

/** Diagrams are drawn in the app's own colours. Mermaid needs the values, not the variables. */
function configureMermaid() {
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string) => styles.getPropertyValue(name).trim() || undefined;

  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    securityLevel: "strict",
    fontFamily: "var(--font-family-base, system-ui, sans-serif)",
    themeVariables: {
      darkMode: document.documentElement.dataset.colorMode === "dark",
      background: token("--color-background"),
      primaryColor: token("--color-background"),
      primaryBorderColor: token("--color-border-strong"),
      primaryTextColor: token("--color-text"),
      secondaryColor: token("--color-surface-alt"),
      tertiaryColor: token("--color-surface"),
      lineColor: token("--color-text-secondary"),
      textColor: token("--color-text"),
    },
  });
}

export async function renderMermaidBlocks(container: HTMLElement): Promise<void> {
  configureMermaid();
  const blocks = container.querySelectorAll<HTMLElement>(
    "pre[data-language='mermaid'] code, pre.mermaid code",
  );

  for (const code of blocks) {
    const pre = code.parentElement;
    if (!pre || pre.classList.contains("mermaid-diagram") || pre.classList.contains("mermaid-error")) {
      continue;
    }

    const source = code.textContent?.trim() ?? "";
    if (source.length === 0) {
      continue;
    }

    const id = `mermaid-${Math.random().toString(36).slice(2, 10)}`;
    try {
      const { svg } = await mermaid.render(id, source);
      const wrapper = document.createElement("div");
      wrapper.className = "mermaid-diagram";
      wrapper.dataset.mermaidRendered = "true";
      wrapper.innerHTML = svg;
      pre.replaceWith(wrapper);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const errorBlock = document.createElement("pre");
      errorBlock.className = "mermaid-error";
      errorBlock.textContent = `Mermaid error: ${message}\n\n${source}`;
      pre.replaceWith(errorBlock);
    }
  }
}
