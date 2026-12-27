import { describe, expect, it } from "vitest";
import { createCommands } from "../commands/registry";
import { createTestContext } from "../commands/testContext";
import { messages } from "../i18n";
import { SUPPORTED_LOCALES, type Locale } from "../i18n/types";
import { helpNames, helpTopics } from "./help";
import { renderMarkdown } from "./markdown";

const commands = createCommands(createTestContext());

function text(locale: Locale, key: string): unknown {
  return key
    .split(".")
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], messages[locale]);
}

describe.each(SUPPORTED_LOCALES)("help in %s", (locale) => {
  const topics = helpTopics(locale, commands, (key) => String(text(locale, key)));

  it("mentions every command", () => {
    const names = helpNames(locale);
    // Each theme and language is a command too; the help has them under Settings.
    const expected = commands.map(({ id }) => id).filter((id) => !/^settings\.(theme|language)\./.test(id));
    expect(expected.filter((id) => !names.includes(id))).toEqual([]);
  });

  it("only uses names that exist", () => {
    const ids = commands.map(({ id }) => id);
    const unknown = helpNames(locale).filter((name) => !ids.includes(name) && typeof text(locale, name) !== "string");
    expect(unknown).toEqual([]);
  });

  it("says the same as the English help", () => {
    expect(new Set(helpNames(locale))).toEqual(new Set(helpNames("en")));
    expect(topics).toHaveLength(helpTopics("en", commands, String).length);
    expect(topics.every((topic) => topic.title && topic.text)).toBe(true);
  });
});

it("shows the name and shortcut that the app uses", () => {
  const [start] = helpTopics("en", commands, (key) => String(text("en", key)));
  expect(start!.title).toBe("Get started");
  expect(start!.text).toMatch(/\*\*Open folder\*\* \(\S+\)/);
  expect(start!.text).toContain("**Files**");
});

it("keeps the backslash in a shortcut", async () => {
  const write = helpTopics("en", commands, (key) => String(text("en", key)))[1]!;
  expect(await renderMarkdown(write.text)).toMatch(/Show syntax help<\/strong> \([^)]*\\\)/);
});
