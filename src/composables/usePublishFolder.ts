import { computed, ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { useI18n } from "../i18n/useI18n";
import { basename } from "../lib/paths";
import { useNewRepository, type SentRepository } from "./useNewRepository";
import { useWindowFocus } from "./useWindowFocus";

interface FilesToPublish {
  files: string[];
  /** Those GitHub would refuse. */
  tooLarge: string[];
  /** Earlier versions are sent as well. */
  hasHistory: boolean;
}

/** Sending a folder that is only on this Mac to a new repository on GitHub. */
export function usePublishFolder(
  login: string,
  folder: string,
  on: {
    /** Save what is edited in these files. False when that failed. */
    save: (files: string[]) => Promise<boolean>;
    published: (repository: SentRepository) => void;
    signedOut: () => void;
  },
) {
  const { t } = useI18n();
  const form = useNewRepository(login, basename(folder), on.signedOut);

  /** Null until the folder is read. */
  const content = ref<FilesToPublish | null>(null);
  const listError = ref("");
  const saving = ref(false);

  const ready = computed(
    () =>
      form.ready &&
      !saving.value &&
      !listError.value &&
      Boolean(content.value?.files.length) &&
      !content.value?.tooLarge.length,
  );

  async function loadFiles() {
    if (form.step !== "form") {
      return;
    }
    try {
      content.value = await invoke<FilesToPublish>("files_to_publish", { folder });
      listError.value = "";
    } catch (reason) {
      listError.value = String(reason);
    }
  }

  async function publish() {
    if (!ready.value || !content.value) {
      return;
    }
    // Only what the user has seen in the list is sent.
    const { files } = content.value;
    saving.value = true;
    const isSaved = await on.save(files).finally(() => (saving.value = false));
    if (!isSaved) {
      return;
    }
    const sent = await form.send({
      folder,
      isNewFolder: false,
      fill: (repository) =>
        invoke("github_publish_folder", {
          repository,
          folder,
          files,
          message: t("github.new.commitMessage"),
        }),
    });
    if (sent) {
      on.published(sent);
    }
  }

  // Files can have come or gone in other apps.
  useWindowFocus(loadFiles);

  return { form, content, listError, ready, publish };
}
