import { describe, expect, it } from "vitest";
import en from "./locales/en";

const sources = import.meta.glob<string>(["../**/*.{ts,vue}", "!../**/*.test.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
});

function exists(key: string) {
  let value: unknown = en;
  for (const part of key.split(".")) {
    value = (value as Record<string, unknown> | undefined)?.[part];
  }
  return typeof value === "string";
}

describe("texts", () => {
  it("has a text for every key the app asks for", () => {
    // A key that is not found is shown as it is, and the type check does not see it.
    const used = Object.entries(sources).flatMap(([file, source]) =>
      [...source.matchAll(/\bt\(\s*["']([\w.]+)["']/g)].map(([, key]) => ({ file, key: key! })),
    );
    expect(used.length).toBeGreaterThan(100);
    expect(used.filter(({ key }) => !exists(key))).toEqual([]);
  });
});
