import { describe, expect, it } from "vitest";
import { readVitePressConfig } from "./readConfig";

const sidebarOf = async (source: string) => (await readVitePressConfig(source)).sidebar;

describe("readVitePressConfig", () => {
  it("reads a sidebar with sections, groups and links", async () => {
    const config = await readVitePressConfig(`
      import { defineConfig } from 'vitepress';
      export default defineConfig({
        srcDir: './pages',
        markdown: { math: true },
        themeConfig: {
          sidebar: {
            '/vinterblod/': [
              { text: 'Songs', collapsed: true, items: [{ text: 'Iron \\'Fire\\'', link: "/vinterblod/iron-fire" }] },
            ],
            '/nordlys/': { base: '/nordlys/', items: [{ text: \`Golden River\`, link: 'golden-river' }] },
          },
        },
      });
    `);
    expect(config).toEqual({
      srcDir: "./pages",
      math: true,
      sidebar: [
        {
          path: "/vinterblod/",
          entries: [
            {
              text: "Songs",
              link: null,
              collapsed: true,
              items: [{ text: "Iron 'Fire'", link: "/vinterblod/iron-fire", collapsed: false, items: [] }],
            },
          ],
        },
        {
          path: "/nordlys/",
          entries: [{ text: "Golden River", link: "/nordlys/golden-river", collapsed: false, items: [] }],
        },
      ],
    });
  });

  it("follows constants, spreads and functions in the same file", async () => {
    const sidebar = await sidebarOf(`
      const first = { text: 'Iron Fire', link: '/iron-fire' } as const;
      function more(): Item[] { return [{ text: 'Iron Dream', link: '/iron-dream' }] }
      const themeConfig = { sidebar: [first, ...more()] } satisfies Theme;
      const config = withMermaid(defineConfig({ themeConfig }));
      export default config;
    `);
    expect(sidebar).toMatchObject([
      { path: "/", entries: [{ text: "Iron Fire" }, { text: "Iron Dream" }] },
    ]);
  });

  it("never runs the config", async () => {
    await readVitePressConfig(`globalThis.ran = true; export default (() => { globalThis.ran = true; return {} })()`);
    expect("ran" in globalThis).toBe(false);
  });

  it("tells a sidebar made by other code from no sidebar", async () => {
    expect(await sidebarOf(`import { sidebar } from './sidebar'; export default { themeConfig: { sidebar } }`)).toBe("unreadable");
    expect(await sidebarOf(`export default { themeConfig: { sidebar: generateSidebar() } }`)).toBe("unreadable");
    expect(await sidebarOf(`export default { title: 'Nordlys' }`)).toBeNull();
  });

  it("gives up on values that point at themselves", async () => {
    expect(await sidebarOf(`const a = b; const b = a; export default { themeConfig: { sidebar: a } }`)).toBe("unreadable");
  });

  it("survives a config that is not finished", async () => {
    expect(await sidebarOf(`export default defineConfig({ themeConfig: { sidebar: [{ text: 'Iron`)).toBeDefined();
  });
});
