import { computed, ref, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { useI18n } from "../i18n/useI18n";
import { docsFiles, type DocsTemplateId } from "../lib/docsTemplates";
import { useNewRepository, type SentRepository } from "./useNewRepository";
import { useRepositoryParent } from "./useRepositoryParent";

export interface NewRepository extends SentRepository {
  folder: string;
  /** Path of the page to open first. */
  frontPage: string;
}

/** Creating a docs repository, with its first files in a new folder on this Mac. */
export function useNewDocsRepository(
  login: string,
  on: { created: (repository: NewRepository) => void; signedOut: () => void },
) {
  const { t, locale } = useI18n();
  const form = useNewRepository(login, "docs", on.signedOut);
  const template = ref<DocsTemplateId>("simple");
  const { parent, load, choose: chooseParent, short } = useRepositoryParent();

  const folder = computed(() => `${parent.value}/${form.slug}`);
  const shownFolder = computed(() => short(folder.value));
  const files = computed(() => docsFiles(template.value, form.name.trim(), locale.value));
  const ready = computed(() => form.ready && Boolean(parent.value));

  watch(parent, () => {
    form.problem = null;
  });

  async function create() {
    if (!ready.value) {
      return;
    }
    const target = folder.value;
    const sent = await form.send({
      folder: target,
      isNewFolder: true,
      fill: (repository) =>
        invoke("github_start_repository", {
          repository,
          folder: target,
          files: files.value,
          message: t("github.new.commitMessage"),
        }),
    });
    if (sent) {
      on.created({ ...sent, folder: target, frontPage: `${target}/${files.value[0]!.path}` });
    }
  }

  void load();

  return { form, template, files, shownFolder, chooseParent, ready, create };
}
