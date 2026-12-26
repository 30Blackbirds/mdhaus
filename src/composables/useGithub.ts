import { reactive } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { useI18n } from "../i18n/useI18n";
import type { Notify } from "./useNotice";

/** Only the name. The access itself is in the keychain and never reaches this side. */
export const GITHUB_LOGIN_STORAGE_KEY = "open-mdhaus-github-login";

/** Where the user signs in and types the code. */
export const GITHUB_DEVICE_URL = "https://github.com/login/device";
/** Where the user chooses the repositories mdHaus may use. */
export const GITHUB_ACCESS_URL = "https://github.com/apps/open-mdhaus/installations/new";

interface GithubAccount {
  login: string;
  repositoryCount: number;
}

/** The GitHub account mdHaus is connected to, if any. */
export function useGithub({ notify }: { notify: Notify }) {
  const { t } = useI18n();
  const github = reactive({
    login: localStorage.getItem(GITHUB_LOGIN_STORAGE_KEY),
    /** Null until GitHub has answered. */
    repositoryCount: null as number | null,
    error: null as string | null,
    connected,
    refresh,
    disconnect,
  });

  function remember(login: string | null) {
    github.login = login;
    github.error = null;
    if (login) {
      localStorage.setItem(GITHUB_LOGIN_STORAGE_KEY, login);
    } else {
      github.repositoryCount = null;
      localStorage.removeItem(GITHUB_LOGIN_STORAGE_KEY);
    }
  }

  function connected(login: string) {
    remember(login);
    notify("success", t("github.connected", { login }));
  }

  /** Asks only when connected: reading the keychain can make macOS ask for permission. */
  async function refresh() {
    if (!github.login) {
      return;
    }
    try {
      const account = await invoke<GithubAccount | null>("github_account");
      if (!github.login) {
        return; // Disconnected while GitHub answered.
      }
      remember(account?.login ?? null);
      github.repositoryCount = account?.repositoryCount ?? null;
      if (!account) {
        notify("info", t("github.accessGone"));
      }
    } catch (error) {
      github.error = t("github.refreshFailed", { error: String(error) });
    }
  }

  async function disconnect() {
    try {
      await invoke("github_disconnect");
      remember(null);
    } catch (error) {
      notify("error", t("github.disconnectFailed", { error: String(error) }));
    }
  }

  return github;
}

export type Github = ReturnType<typeof useGithub>;
