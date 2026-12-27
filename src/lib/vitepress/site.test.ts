import { describe, expect, it } from "vitest";
import fixture from "../../commands/fixtures/files.da.seed-42.json";
import type { FileTreeNode } from "../../types/files";
import { resolveDocumentLink } from "./links";
import type { VitePressConfig } from "./readConfig";
import { buildDocsSite, findSiteFolders } from "./site";

const ROOT = "/songs/docs";
const files = [...fixture.map((path) => `${ROOT}/${path}`), `${ROOT}/index.md`, `${ROOT}/nordlys/index.md`, "/songs/README.md"];
const link = (href: string, currentFile = `${ROOT}/vinterblod/iron-fire.md`) =>
  resolveDocumentLink(href, { root: ROOT, currentFile, files });

describe("resolveDocumentLink", () => {
  it.each([
    ["/vinterblod/iron-dream", "vinterblod/iron-dream.md"],
    ["/vinterblod/iron-dream.html", "vinterblod/iron-dream.md"],
    ["./iron-dream.md", "vinterblod/iron-dream.md"],
    ["../nordlys/", "nordlys/index.md"],
    ["/nordlys", "nordlys/index.md"],
    ["/", "index.md"],
    ["/k%C3%B8benhavn-kalder/iron-demon", "københavn-kalder/iron-demon.md"],
  ])("finds the file of %s", (href, path) => {
    expect(link(href)).toEqual({ path: `${ROOT}/${path}`, heading: null });
  });

  it("keeps the heading", () => {
    expect(link("/vinterblod/iron-dream?x=1#chorus")?.heading).toBe("chorus");
  });

  it("finds nothing for other sites and pages that are not there", () => {
    expect(link("https://example.com/vinterblod/iron-dream")).toBeNull();
    expect(link("mailto:band@example.com")).toBeNull();
    expect(link("/vinterblod/lost-tape")).toBeNull();
  });
});

const page = (text: string, path: string) => ({ text, link: path, collapsed: false, items: [] });
const config = (sidebar: VitePressConfig["sidebar"]): VitePressConfig => ({ srcDir: ".", math: false, sidebar });
const build = (sidebar: VitePressConfig["sidebar"]) => buildDocsSite(ROOT, config(sidebar), files, { notInSidebar: "Other" });

describe("buildDocsSite", () => {
  it("shows pages in the order of the sidebar, and the rest last", () => {
    const site = build([
      {
        path: "/",
        entries: [
          page("Iron Fire", "/vinterblod/iron-fire"),
          { ...page("Nordlys", "/nordlys/"), collapsed: true, items: [page("Lost Tape", "/nordlys/lost-tape")] },
          page("Shop", "https://example.com"),
        ],
      },
    ]);
    const [song, group, other] = site.pages!;
    expect(song).toMatchObject({ name: "Iron Fire", path: `${ROOT}/vinterblod/iron-fire.md`, missing: false });
    expect(group).toMatchObject({ name: "Nordlys", closed: true });
    expect(group!.children).toMatchObject([
      { name: "Nordlys", path: `${ROOT}/nordlys/index.md` },
      { name: "Lost Tape", missing: true },
    ]);
    expect(other).toMatchObject({ name: "Other", closed: true });
    expect(other!.children).toHaveLength(files.length - 3);
    expect(site.pages).toHaveLength(3);
  });

  it("names the sections of a site with several sidebars after their folder", () => {
    const site = build([
      { path: "/vinterblod/", entries: [page("Iron Fire", "/vinterblod/iron-fire")] },
      { path: "/", entries: [page("Home", "/")] },
    ]);
    expect(site.pages!.slice(0, 2).map(({ name }) => name)).toEqual(["vinterblod", "docs"]);
  });

  it("has no pages to show without a sidebar", () => {
    expect(build(null)).toMatchObject({ pages: null, sidebarUnreadable: false });
    expect(build("unreadable")).toMatchObject({ pages: null, sidebarUnreadable: true });
  });
});

describe("findSiteFolders", () => {
  it("finds the site nearest to the open folder first", () => {
    const dir = (path: string, children: FileTreeNode[] = []): FileTreeNode => ({
      name: path.split("/").pop()!,
      path,
      kind: "dir",
      children,
    });
    const tree = [
      dir("/songs/apps", [dir("/songs/apps/deep", [dir("/songs/apps/deep/.vitepress")])]),
      dir("/songs/docs", [dir("/songs/docs/.vitepress")]),
    ];
    expect(findSiteFolders(tree)).toEqual(["/songs/docs", "/songs/apps/deep"]);
  });
});
