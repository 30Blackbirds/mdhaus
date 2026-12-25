import { computed, type Ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { useI18n } from "../i18n/useI18n";
import { AI_APPS, fileReference, type AiAppId, type LineRange } from "../lib/aiReference";
import { basename, dirname, relativePath } from "../lib/paths";
import type { AppPreferences } from "../types/preferences";
import type { Notify } from "./useNotice";

interface AiAppOptions {
  preferences: AppPreferences;
  workspaceRoot: Readonly<Ref<string | null>>;
  notify: Notify;
}

/** Copies paths and references, and opens files in the AI app chosen in settings. */
export function useAiApp({ preferences, workspaceRoot, notify }: AiAppOptions) {
  const { t } = useI18n();

  function nameOf(id: AiAppId): string {
    if (id === "other") {
      const path = preferences.aiOtherApp;
      return path ? basename(path).replace(/\.app$/, "") : t("settings.aiOther");
    }
    return AI_APPS.find((app) => app.id === id)?.name ?? id;
  }

  const appName = computed(() => nameOf(preferences.aiApp));
  const referenceTo = (path: string, lines: LineRange | null = null) =>
    fileReference(path, workspaceRoot.value, lines);

  async function copy(text: string, message: string): Promise<boolean> {
    try {
      // First thing after the click: WebKit only allows copying as a direct result of one.
      await navigator.clipboard.writeText(text);
    } catch (error) {
      notify("error", t("notices.copyFailed", { error: String(error) }));
      return false;
    }
    notify("success", message);
    return true;
  }

  const copyText = (text: string) => copy(text, t("notices.copied", { text }));
  const copyPath = (path: string, full = false) =>
    copyText(full ? path : relativePath(path, workspaceRoot.value));

  function copyReference(path: string, lines: LineRange | null = null) {
    const reference = referenceTo(path, lines);
    return copy(reference, t("notices.copiedReference", { reference, app: appName.value }));
  }

  /** Opens the file in the app. The reference is copied too, ready to paste into the chat. */
  async function openInApp(path: string, lines: LineRange | null = null) {
    const appId = preferences.aiApp;
    const app = appName.value;
    const reference = referenceTo(path, lines);
    const inTerminal = appId === "claude-code";
    const message = inTerminal
      ? t("notices.openedTerminal", { reference })
      : t("notices.openedInApp", { name: basename(path), app, reference });
    if (!(await copy(reference, message))) {
      return;
    }

    try {
      await invoke("open_in_app", {
        appId,
        path: inTerminal ? (workspaceRoot.value ?? dirname(path)) : path,
        pickedApp: appId === "other" ? preferences.aiOtherApp : null,
      });
    } catch (error) {
      notify("error", t("notices.openAppFailed", { app, error: String(error) }));
    }
  }

  const send = (path: string, lines: LineRange | null = null) =>
    preferences.aiMode === "open" ? openInApp(path, lines) : copyReference(path, lines);

  /** "Another app" needs a program; without one the previous choice is kept. */
  async function choose(id: AiAppId) {
    if (id === "other") {
      const picked = await open({
        defaultPath: "/Applications",
        filters: [{ name: "App", extensions: ["app"] }],
      });
      if (typeof picked !== "string") {
        return;
      }
      preferences.aiOtherApp = picked;
    }
    preferences.aiApp = id;
    notify("info", t("notices.aiApp", { app: appName.value }));
  }

  return { appName, choose, copyPath, copyReference, openInApp, referenceTo, send };
}
