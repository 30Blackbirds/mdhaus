import { beforeEach, describe, expect, it } from "vitest";
import { loadPreferences, PREFERENCES_STORAGE_KEY, savePreferences } from "./preferences";

beforeEach(() => localStorage.clear());

describe("preferences", () => {
  it("keeps settings saved before the AI app existed", () => {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, '{"spellcheck":false,"autoBackup":true}');
    expect(loadPreferences()).toEqual({
      spellcheck: false,
      suggestSyntax: true,
      autoBackup: true,
      readingAid: true,
      aiApp: null,
      aiMode: "copy",
      aiOtherApp: null,
    });
  });

  it("falls back when a stored value is unknown or broken", () => {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, '{"aiApp":"gone","aiMode":7,"aiOtherApp":3}');
    expect(loadPreferences()).toMatchObject({ aiApp: null, aiMode: "copy", aiOtherApp: null });
    localStorage.setItem(PREFERENCES_STORAGE_KEY, "{");
    expect(loadPreferences().spellcheck).toBe(true);
  });

  it("saves one setting without losing the others", () => {
    savePreferences({ aiApp: "cursor" });
    savePreferences({ aiMode: "open" });
    expect(loadPreferences()).toMatchObject({ aiApp: "cursor", aiMode: "open", spellcheck: true });
  });
});
