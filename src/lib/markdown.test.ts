import { describe, expect, it } from "vitest";
import { renderMarkdown } from "./markdown";

function parse(html: string): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = html;
  return root;
}

describe("renderMarkdown output is safe", () => {
  it("drops script tags written as raw HTML", async () => {
    const root = parse(await renderMarkdown("Hello\n\n<script>window.pwned = 1</script>"));
    expect(root.querySelector("script")).toBeNull();
  });

  it("drops inline event handlers", async () => {
    const root = parse(await renderMarkdown('<img src="x.png" onerror="window.pwned = 1">'));
    const img = root.querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.hasAttribute("onerror")).toBe(false);
  });

  it("removes javascript: URLs from markdown links", async () => {
    const root = parse(await renderMarkdown("[click](javascript:alert(1))"));
    const href = root.querySelector("a")?.getAttribute("href") ?? "";
    expect(href.toLowerCase()).not.toContain("javascript:");
  });

  it("cannot break out of a link href with a quote", async () => {
    const root = parse(await renderMarkdown('[x](https://example.com/"onmouseover="alert(1))'));
    const link = root.querySelector("a");
    expect(link?.hasAttribute("onmouseover")).toBe(false);
  });

  it("drops iframes, forms and style blocks", async () => {
    const root = parse(
      await renderMarkdown(
        '<iframe src="https://example.com"></iframe>\n\n<form action="https://example.com"><input name="q"></form>\n\n<style>body{display:none}</style>',
      ),
    );
    expect(root.querySelector("iframe")).toBeNull();
    expect(root.querySelector("form")).toBeNull();
    expect(root.querySelector("style")).toBeNull();
  });

  it("cannot inject markup through a fenced code language", async () => {
    const root = parse(await renderMarkdown('```x"><img src=x onerror=alert(1)>\ncode\n```'));
    expect(root.querySelector("img")).toBeNull();
  });
});

describe("renderMarkdown keeps code as text", () => {
  it("shows HTML inside a fenced code block literally", async () => {
    const root = parse(await renderMarkdown("```html\n<b>bold</b>\n```"));
    expect(root.querySelector("pre code")?.textContent).toBe("<b>bold</b>");
    expect(root.querySelector("pre b")).toBeNull();
  });

  it("shows HTML inside inline code literally", async () => {
    const root = parse(await renderMarkdown("Use `<em>tag</em>` here"));
    expect(root.querySelector("code")?.textContent).toBe("<em>tag</em>");
    expect(root.querySelector("code em")).toBeNull();
  });

  it("keeps the mermaid marker on diagram blocks", async () => {
    const root = parse(await renderMarkdown("```mermaid\ngraph TD; A-->B\n```"));
    const pre = root.querySelector("pre");
    expect(pre?.dataset.language).toBe("mermaid");
    expect(pre?.textContent).toContain("A-->B");
  });
});

describe("renderMarkdown keeps preview features", () => {
  it("keeps heading anchors used by the outline", async () => {
    const root = parse(await renderMarkdown("# Setlist\n\n## Encore\n\n## Location"));
    const ids = Array.from(root.querySelectorAll("[id]")).map((el) => el.id);
    expect(ids).toEqual(expect.arrayContaining(["setlist", "encore", "location"]));
  });

  it("still strips clobbering ids outside headings", async () => {
    const root = parse(await renderMarkdown('<div id="location">x</div>\n\n<img name="cookie" src="a.png">'));
    expect(root.querySelector("div#location")).toBeNull();
    expect(root.querySelector("img")?.hasAttribute("name")).toBe(false);
  });

  it("keeps task list checkboxes", async () => {
    const root = parse(await renderMarkdown("- [x] Tune guitar\n- [ ] Load van"));
    const boxes = root.querySelectorAll<HTMLInputElement>("input[type='checkbox']");
    expect(boxes).toHaveLength(2);
    expect(boxes[0].checked).toBe(true);
  });

  it("keeps wikilink data attributes", async () => {
    const root = parse(
      await renderMarkdown("See [[tour-notes]]", {
        workspaceFiles: ["/docs/tour-notes.md"],
        currentFilePath: "/docs/index.md",
      }),
    );
    const link = root.querySelector<HTMLAnchorElement>("a.markdown-wikilink");
    expect(link?.dataset.wikilinkPath).toBe("/docs/tour-notes.md");
  });

  it("keeps KaTeX math output", async () => {
    const root = parse(await renderMarkdown("Energy $E = mc^2$"));
    expect(root.querySelector(".katex")).not.toBeNull();
  });

  it("keeps normal https links", async () => {
    const root = parse(await renderMarkdown("[site](https://example.com/page)"));
    expect(root.querySelector("a")?.getAttribute("href")).toBe("https://example.com/page");
  });

  it("shows a placeholder that is not HTML", async () => {
    expect(await renderMarkdown("Play <song_name> first")).toContain("Play &lt;song_name&gt; first");
  });
});

describe.each([
  ["a note", null],
  ["a page of a site", { math: false }],
])("colors in %s", (_name, site) => {
  const render = async (markdown: string) =>
    parse(await renderMarkdown(markdown, { workspaceFiles: [], currentFilePath: null, site }));
  const colors = (root: HTMLElement) =>
    [...root.querySelectorAll<HTMLElement>("[data-color]")].map((swatch) => swatch.style.getPropertyValue("--swatch").trim());

  it("get a swatch in inline code, and other code does not", async () => {
    const root = await render("Use `#3b82f6` or `bg-red-500`, not `npm test`.");
    expect(colors(root)).toEqual(["#3b82f6", "#ef4444"]);
    expect(root.querySelector("code.bg-surface")?.textContent).toBe("npm test");
  });

  it("are shown as a palette, also with a box around it", async () => {
    expect(colors(await render("Palette\n\n:::colors\n#ef4444 #22c55e\n:::"))).toEqual(["#ef4444", "#22c55e"]);
    if (site) {
      const root = await render(":::: tip\n:::colors\n#ef4444\n:::\n::::");
      expect(root.querySelector(".docs-box--tip .color-palette")).not.toBeNull();
    }
  });

  it("are shown in pairs with their contrast", async () => {
    const root = await render(
      ":::colors-contrast\n| Foreground | Background | Usage |\n|---|---|---|\n| #ffffff | #2563eb | Title |\n| #999999 | #ffffff | Hint |\n:::",
    );
    const ratios = [...root.querySelectorAll(".color-contrast-cell")].map((cell) => cell.textContent);
    expect(ratios).toEqual(["5.17:1 AA", "2.85:1 Fail"]);
  });

  it("are left as text in a code block", async () => {
    expect(colors(await render("```css\ncolor: #3b82f6;\n```"))).toEqual([]);
  });

  it("cannot bring in markup", async () => {
    const root = await render(':::colors\n"><img/src="x"onerror="alert(1)">\n:::');
    expect(root.querySelector("img")).toBeNull();
  });
});
