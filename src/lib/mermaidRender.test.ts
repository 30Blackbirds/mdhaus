import { afterEach, describe, expect, it, vi } from "vitest";
import { buildHtmlDocument } from "./exportHtmlDocument";
import { drawDiagramsForPaper } from "./mermaidRender";
import { PRINT_ROOT_ID, printMarkdownDocument } from "./printDocument";
import { APP_THEME } from "./theme";

const { initialize } = vi.hoisted(() => ({ initialize: vi.fn() }));

// jsdom cannot measure text, so the drawing itself is tried in a browser.
vi.mock("mermaid", () => ({
  default: {
    initialize,
    render: async (id: string, source: string) => {
      if (source.includes("broken")) {
        throw new Error("Parse error");
      }
      return { svg: `<svg id="${id}"><text>${source}</text></svg>` };
    },
  },
}));

const DIAGRAM = "```mermaid\nflowchart LR\n```";

afterEach(() => {
  document.getElementById(PRINT_ROOT_ID)?.remove();
  delete document.documentElement.dataset.colorMode;
  vi.restoreAllMocks();
});

describe("diagrams that leave the app", () => {
  it("are drawn in an exported file", async () => {
    const html = await buildHtmlDocument({ title: "Setlist", markdown: DIAGRAM });
    expect(html).toContain('<div class="mermaid-diagram"');
    expect(html).toContain("<svg");
    expect(html).not.toContain("data-language");
  });

  it("are drawn on paper, in light colors when the app is dark", async () => {
    document.documentElement.dataset.colorMode = "dark";
    let printed: HTMLElement | null = null;
    vi.spyOn(window, "focus").mockImplementation(() => {});
    vi.spyOn(window, "print").mockImplementation(() => {
      printed = document.getElementById(PRINT_ROOT_ID)?.cloneNode(true) as HTMLElement;
      window.dispatchEvent(new Event("afterprint"));
    });

    await printMarkdownDocument({ title: "Setlist", markdown: DIAGRAM });

    const page = printed as unknown as HTMLElement;
    expect(page.querySelector(".mermaid-diagram svg")).not.toBeNull();
    expect(page.style.getPropertyValue("--color-text")).toBe(APP_THEME.light.colors?.text);
    expect(initialize.mock.lastCall?.[0].themeVariables.darkMode).toBe(false);
  });

  it("are left as code when they cannot be drawn", async () => {
    const broken = '<pre data-language="mermaid"><code>broken</code></pre>';
    const html = await drawDiagramsForPaper(`${broken}<pre data-language="mermaid"><code>pie</code></pre>`);
    expect(html).toContain(broken);
    expect(html).toContain("<text>pie</text>");
  });
});
