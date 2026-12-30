import { expect, it } from "vitest";
import changelog from "../../CHANGELOG.md?raw";
import packageJson from "../../package.json?raw";
import { newsTopics } from "./news";

it("starts with the version of the app, and leaves out what is not published", () => {
  const topics = newsTopics(changelog);
  expect(topics[0]!.title).toBe(JSON.parse(packageJson).version);
  expect(topics.map(({ title }) => title)).not.toContain("Unreleased");
  expect(topics.every(({ text }) => text)).toBe(true);
});

it("puts the groups below the version", () => {
  expect(newsTopics("# Changelog\n\n## Unreleased\n\n- Soon\n\n## 1.0.0\n\n### Fixed\n\n- A\n")).toEqual([
    { title: "1.0.0", text: "#### Fixed\n\n- A" },
  ]);
});
