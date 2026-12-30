import { effectScope } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useNotice } from "./useNotice";

describe("useNotice", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const setup = () => effectScope().run(useNotice)!;

  it("hides a message by itself, but keeps an error until it is closed", () => {
    const { notice, notify, dismiss } = setup();

    notify("success", "Saved");
    vi.advanceTimersByTime(5000);
    expect(notice.value).toBeNull();

    notify("error", "Push failed");
    vi.advanceTimersByTime(60_000);
    expect(notice.value?.message).toBe("Push failed");
    dismiss();
    expect(notice.value).toBeNull();
  });

  it("gives a new message its full time", () => {
    const { notice, notify } = setup();
    notify("info", "First");
    vi.advanceTimersByTime(4000);
    notify("info", "Second");
    vi.advanceTimersByTime(4000);
    expect(notice.value?.message).toBe("Second");
  });
});
