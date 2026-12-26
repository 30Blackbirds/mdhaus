import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({ invoke }));
vi.mock("../i18n/useI18n", async () => {
  const { createI18n } = await import("../i18n");
  return { useI18n: () => createI18n() };
});

import { GITHUB_LOGIN_STORAGE_KEY, useGithub } from "./useGithub";

function setup(login?: string) {
  if (login) {
    localStorage.setItem(GITHUB_LOGIN_STORAGE_KEY, login);
  }
  const notify = vi.fn();
  return { github: useGithub({ notify }), notify };
}

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
});

describe("useGithub", () => {
  it("does not touch the keychain before the user has connected", async () => {
    const { github } = setup();
    await github.refresh();
    expect(invoke).not.toHaveBeenCalled();
  });

  it("remembers who is connected", () => {
    const { github, notify } = setup();
    github.connected("ronjariff");
    expect(notify).toHaveBeenCalledWith("success", expect.stringContaining("ronjariff"));
    expect(setup().github.login).toBe("ronjariff");
  });

  it("shows how many repositories it can use", async () => {
    const { github } = setup("ronjariff");
    invoke.mockResolvedValue({ login: "ronjariff", repositoryCount: 4 });
    await github.refresh();
    expect(github.repositoryCount).toBe(4);
  });

  it("says so when the access was removed on GitHub", async () => {
    const { github, notify } = setup("ronjariff");
    invoke.mockResolvedValue(null);
    await github.refresh();
    expect(github.login).toBeNull();
    expect(localStorage.getItem(GITHUB_LOGIN_STORAGE_KEY)).toBeNull();
    expect(notify).toHaveBeenCalledOnce();
  });

  it("stays connected when GitHub cannot be reached", async () => {
    const { github } = setup("ronjariff");
    invoke.mockRejectedValue("offline");
    await github.refresh();
    expect(github.login).toBe("ronjariff");
    expect(github.error).toContain("offline");
  });

  it("stays disconnected when an answer comes late", async () => {
    const { github } = setup("ronjariff");
    let answer!: (account: unknown) => void;
    invoke.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const refreshing = github.refresh();
    await github.disconnect();
    answer({ login: "ronjariff", repositoryCount: 4 });
    await refreshing;
    expect(github.login).toBeNull();
  });

  it("stays connected when the keychain says no to disconnecting", async () => {
    const { github, notify } = setup("ronjariff");
    invoke.mockRejectedValue("denied");
    await github.disconnect();
    expect(github.login).toBe("ronjariff");
    expect(notify).toHaveBeenCalledWith("error", expect.stringContaining("denied"));
  });
});
