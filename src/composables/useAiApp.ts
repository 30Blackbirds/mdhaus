import { computed, ref, type Ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { useI18n } from "../i18n/useI18n";
import {
  AI_APPS,
  fileReference,
  fileText,
  findAiApp,
  takesText,
  type AiAppId,
  type LineRange,
} from "../lib/aiReference";
import { basename, dirname, relativePath } from "../lib/paths";
import type { AppPreferences } from "../types/preferences";
import type { Notify } from "./useNotice";

interface AiAppOptions {
  preferences: AppPreferences;
  workspaceRoot: Readonly<Ref<string | null>>;
  notify: Notify;
  /** The text of a file, with unsaved changes. At once for an open file. */
  readText: (path: string) => string | Promise<string>;
  /** Asks which AI to use, and then goes on. */
  askForApp: (goOn: () => unknown) => void;
}

/** Copies paths, references and text, and opens the AI chosen in settings. */
export function useAiApp({ preferences, workspaceRoot, notify, readText, askForApp }: AiAppOptions) {
  const { t } = useI18n();

  const app = computed(() => findAiApp(preferences.aiApp));
  const appName = computed(() => {
    if (!app.value) {
      return t("ai.none");
    }
    if (app.value.kind === "browser") {
      return t("ai.browser");
    }
    const picked = preferences.aiOtherApp;
    return app.value.name ?? (picked ? basename(picked).replace(/\.app$/, "") : t("settings.aiOther"));
  });
  const asText = computed(() => takesText(app.value));
  const canOpen = computed(() => app.value?.kind !== "browser");

  const installed = ref<string[]>([]);
  /** For GTSelect: what is on this Mac first, then the rest. */
  const options = computed(() => {
    const known = AI_APPS.flatMap(({ id, name }) => (name ? [{ value: id as string, label: name as string }] : []));
    const isHere = ({ value }: { value: string }) => installed.value.includes(value);
    return [
      { label: t("ai.onThisMac"), options: known.filter(isHere) },
      {
        label: t("ai.others"),
        options: [
          ...known.filter((option) => !isHere(option)),
          { value: "browser", label: t("ai.browserChat") },
          { value: "other", label: t("settings.aiOther") },
        ],
      },
    ].filter((group) => group.options.length > 0);
  });

  async function findInstalled() {
    // Without the answer the list is still complete, only in one group.
    installed.value = (await invoke<string[]>("installed_ai_apps").catch(() => null)) ?? [];
  }

  const referenceTo = (path: string, lines: LineRange | null = null) =>
    fileReference(path, workspaceRoot.value, lines, app.value?.style);

  async function copy(text: string | Promise<string>, message: string): Promise<boolean> {
    try {
      // First thing after the click: WebKit only allows copying as a direct result of one. A text
      // that has to be read first is handed over as a promise for the same reason.
      await (typeof text === "string"
        ? navigator.clipboard.writeText(text)
        : navigator.clipboard.write([new ClipboardItem({ "text/plain": text })]));
    } catch (error) {
      notify("error", t("notices.copyFailed", { error: String(error) }));
      return false;
    }
    notify("success", message);
    return true;
  }

  function copyPath(path: string, full = false) {
    const text = full ? path : relativePath(path, workspaceRoot.value);
    return copy(text, t("notices.copied", { text }));
  }

  function copyReference(path: string, lines: LineRange | null = null) {
    const reference = referenceTo(path, lines);
    return copy(reference, t("notices.copiedReference", { reference, app: appName.value }));
  }

  function copyText(
    path: string,
    lines: LineRange | null = null,
    message = t("notices.copiedText", { name: basename(path) }),
  ) {
    const source = readText(path);
    const prepare = (text: string) => fileText(path, workspaceRoot.value, text, lines);
    return copy(typeof source === "string" ? prepare(source) : source.then(prepare), message);
  }

  /** Opens the AI. What it needs is copied too, ready to paste. */
  async function openInApp(path: string, lines: LineRange | null = null) {
    const chosen = app.value;
    if (!chosen) {
      askForApp(() => openInApp(path, lines));
      return;
    }
    if (!canOpen.value) {
      await copyText(path, lines);
      return;
    }

    const name = appName.value;
    const reference = referenceTo(path, lines);
    const inTerminal = chosen.kind === "terminal";
    const copied = asText.value
      ? await copyText(path, lines, t("notices.openedChat", { app: name }))
      : await copy(
          reference,
          inTerminal
            ? t("notices.openedTerminal", { reference, app: name })
            : t("notices.openedInApp", { name: basename(path), app: name, reference }),
        );
    if (!copied) {
      return;
    }

    try {
      await invoke("open_in_app", {
        appId: chosen.id,
        path: inTerminal ? (workspaceRoot.value ?? dirname(path)) : path,
        pickedApp: chosen.id === "other" ? preferences.aiOtherApp : null,
      });
    } catch (error) {
      notify("error", t("notices.openAppFailed", { app: name, error: String(error) }));
    }
  }

  async function send(path: string, lines: LineRange | null = null) {
    if (!app.value) {
      askForApp(() => send(path, lines));
    } else if (preferences.aiMode === "open") {
      await openInApp(path, lines);
    } else {
      await (asText.value ? copyText(path, lines) : copyReference(path, lines));
    }
  }

  /** "Another app" needs a program; without one the previous choice is kept. */
  async function choose(id: AiAppId): Promise<boolean> {
    if (id === "other") {
      const picked = await open({
        defaultPath: "/Applications",
        filters: [{ name: "App", extensions: ["app"] }],
      });
      if (typeof picked !== "string") {
        return false;
      }
      preferences.aiOtherApp = picked;
    }
    preferences.aiApp = id;
    return true;
  }

  return {
    appName,
    asText,
    canOpen,
    choose,
    copyPath,
    copyReference,
    copyText,
    findInstalled,
    openInApp,
    options,
    referenceTo,
    send,
  };
}

export type AiAppChoice = ReturnType<typeof useAiApp>;
