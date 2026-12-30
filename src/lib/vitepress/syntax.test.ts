import { describe, expect, it } from "vitest";
import { renderMarkdown } from "../markdown";

async function render(markdown: string, math = false): Promise<HTMLElement> {
  const root = document.createElement("div");
  root.innerHTML = await renderMarkdown(markdown, { workspaceFiles: [], currentFilePath: null, site: { math } });
  return root;
}

const texts = (root: HTMLElement, selector: string) =>
  [...root.querySelectorAll(selector)].map((element) => element.textContent!.trim());

describe("boxes", () => {
  it("shows a container with its own or the usual title", async () => {
    const root = await render("Verse\n::: tip\nTune **down**\n:::\n\n::: danger Loud\nStep back\n:::\n\nChorus");
    expect(texts(root, ".docs-box__title")).toEqual(["TIP", "Loud"]);
    expect(root.querySelector(".docs-box--tip strong")?.textContent).toBe("down");
    expect(root.lastElementChild?.textContent).toBe("Chorus");
  });

  it("folds details, and nests boxes with more colons outside", async () => {
    const root = await render(":::: details Setlist {open}\n::: warning\nEncore\n:::\n::::");
    expect(texts(root, "summary")).toEqual(["Setlist"]);
    expect(root.querySelector("details .docs-box--warning")?.textContent).toContain("Encore");
    expect(root.textContent).not.toContain(":::");
  });

  it("does not end a box at colons inside code", async () => {
    const root = await render("::: info\n```md\n::: tip\n:::\n```\nStill inside\n:::");
    expect(root.querySelector(".docs-box pre")?.textContent).toBe("::: tip\n:::");
    expect(root.querySelector(".docs-box--info")?.textContent).toContain("Still inside");
  });

  it("shows GitHub alerts, and leaves other quotes and containers alone", async () => {
    const root = await render("> [!NOTE]\n> Bring a **capo**\n\n> Just a quote\n\n::: unknown\nText\n:::");
    expect(texts(root, ".docs-box--note .docs-box__title")).toEqual(["NOTE"]);
    expect(root.querySelector(".docs-box--note strong")).not.toBeNull();
    expect(texts(root, "blockquote")).toEqual(["Just a quote"]);
    expect(root.textContent).toContain("::: unknown");
  });
});

describe("code", () => {
  const group = "::: code-group\n```sh [npm]\nnpm i\n```\n\n```sh{1} [pnpm]\npnpm add\n```\n:::";

  it("shows a code group as tabs with the first one chosen", async () => {
    const root = await render(`${group}\n\n${group}`);
    expect(texts(root, ".docs-tabs__tab")).toEqual(["npm", "pnpm", "npm", "pnpm"]);
    const [first, second] = [...root.querySelectorAll(".docs-tabs")].map((tabs) => [
      ...tabs.querySelectorAll<HTMLInputElement>("input"),
    ]);
    expect(first!.map((input) => input.checked)).toEqual([true, false]);
    expect(first![0]!.name).toBe(first![1]!.name);
    expect(first![0]!.name).not.toBe(second![0]!.name);
    expect(root.querySelector("label + pre")?.textContent).toBe("npm i");
  });

  it("reads the language without the options after it", async () => {
    const root = await render("```ts:line-numbers {1}\nplay()\n```");
    expect(root.querySelector("pre")?.dataset.language).toBe("ts");
  });
});

describe("Vue components", () => {
  it("shows a component as a box with its name and attributes", async () => {
    const root = await render('Demo:\n<CodePreview\n  name="riff"\n  :bars="a > 4 ? 1 : 2"\n/>\nAfter');
    expect(texts(root, ".docs-component__name")).toEqual(["CodePreview"]);
    expect(texts(root, ".docs-component__attributes")).toEqual(['name="riff"\n:bars="a > 4 ? 1 : 2"']);
    expect(root.lastElementChild?.textContent).toBe("After");
  });

  it("keeps what is written inside a component", async () => {
    const root = await render("<DosDonts>\n  <DoItem>Tune **first**</DoItem>\n  <DontItem>Rush</DontItem>\n</DosDonts>\n\nEnd");
    expect(texts(root, ".docs-component .docs-component .docs-component__name")).toEqual(["DoItem", "DontItem"]);
    expect(root.querySelector(".docs-component strong")?.textContent).toBe("first");
    expect(root.lastElementChild?.textContent).toBe("End");
  });

  it("shows components in a sentence and in plain HTML by name", async () => {
    const root = await render('Press <Badge type="tip" /> now\n\n<div>\n  <my-player loud>Solo</my-player>\n</div>');
    expect(texts(root, "p .docs-component__name")).toEqual(["Badge"]);
    expect(root.querySelector("div")?.textContent).toMatch(/my-player\s*Solo/);
  });

  it("leaves components in code as text", async () => {
    const root = await render("Use `<GTButton />`:\n\n```vue\n<GTButton />\n```");
    expect(root.querySelector(".docs-component__name")).toBeNull();
    expect(texts(root, "code")).toEqual(["<GTButton />", "<GTButton />"]);
  });

  it("hides scripts and styles", async () => {
    const root = await render("<script setup>\nimport A from './A.vue'\n\nconst b = '<B />'\n</script>\n\n# Song\n\n<style>\np { color: red }\n</style>");
    expect(root.textContent!.trim()).toBe("Song");
  });

  it("cannot be used to run code", async () => {
    const root = await render(
      '<Foo a="<img src=x onerror=alert(1)>" />\n\n::: tip <img src=x onerror=alert(1)>\nx\n:::\n\n::: code-group\n```js [<img src=x onerror=alert(1)>]\nx\n```\n:::',
    );
    expect(root.querySelector("img")).toBeNull();
  });
});

describe("a page of a site", () => {
  it("keeps the lines of a paragraph together and uses the ids of headings", async () => {
    const root = await render("## Install {#setup}\n\none\ntwo");
    expect(root.querySelector("h2")).toMatchObject({ id: "setup", textContent: "Install" });
    expect(root.querySelector("br")).toBeNull();
  });

  it("shows formulas only when the site does", async () => {
    expect((await render("From $5 to $10")).querySelector(".katex")).toBeNull();
    expect((await render("Is $x^2$", true)).querySelector(".katex")).not.toBeNull();
  });

  it("does not change other documents", async () => {
    const html = await renderMarkdown("::: tip\nText\n:::");
    expect(html).toContain("::: tip");
  });
});
