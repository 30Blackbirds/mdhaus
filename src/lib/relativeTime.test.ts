import { describe, expect, it } from "vitest";
import { relativeTime } from "./relativeTime";

const now = Date.parse("2026-12-25T12:00:00Z");

describe("relativeTime", () => {
  it("uses the largest unit that fits", () => {
    expect(relativeTime("2026-12-25T11:59:30Z", "en", now)).toBe("now");
    expect(relativeTime("2026-12-25T11:15:00Z", "en", now)).toBe("45 minutes ago");
    expect(relativeTime("2026-12-25T10:00:00+02:00", "en", now)).toBe("4 hours ago");
    expect(relativeTime("2026-12-22T12:00:00Z", "en", now)).toBe("3 days ago");
    expect(relativeTime("2024-12-01T12:00:00Z", "en", now)).toBe("2 years ago");
  });

  it("follows the language of the app", () => {
    expect(relativeTime("2026-12-22T12:00:00Z", "da", now)).toBe("for 3 dage siden");
    expect(relativeTime("2026-12-22T12:00:00Z", "de", now)).toBe("vor 3 Tagen");
  });

  it("does not show a time in the future", () => {
    expect(relativeTime("2026-12-25T12:05:00Z", "en", now)).toBe("now");
  });
});
