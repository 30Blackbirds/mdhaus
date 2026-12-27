import { computed, shallowRef, watch, type Ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { useI18n } from "../i18n/useI18n";
import { isInside } from "../lib/paths";
import { readVitePressConfig, type VitePressConfig } from "../lib/vitepress/readConfig";
import { buildDocsSite, findSiteFolders, type DocsSite } from "../lib/vitepress/site";
import type { FileTreeNode } from "../types/files";

/** The VitePress site in the open folder, if there is one. The first with a config counts. */
export function useDocsSite({
  fileTree,
  workspaceFiles,
  filePath,
}: {
  fileTree: Ref<FileTreeNode[]>;
  workspaceFiles: Ref<string[]>;
  filePath: Ref<string | null>;
}) {
  const { t } = useI18n();
  const found = shallowRef<{ folder: string; config: VitePressConfig } | null>(null);

  async function findSite(tree: FileTreeNode[]) {
    for (const folder of findSiteFolders(tree)) {
      const source = await invoke<string | null>("read_docs_config", { folder }).catch(() => null);
      if (source !== null) {
        return { folder, config: await readVitePressConfig(source) };
      }
    }
    return null;
  }

  watch(
    fileTree,
    async (tree) => {
      const site = await findSite(tree);
      // The folder may have changed while waiting.
      if (fileTree.value === tree) {
        found.value = site;
      }
    },
    { immediate: true },
  );

  const site = computed<DocsSite | null>(
    () =>
      found.value &&
      buildDocsSite(found.value.folder, found.value.config, workspaceFiles.value, {
        notInSidebar: t("files.notInSidebar"),
      }),
  );
  /** The site when the open file is one of its pages. */
  const openPageSite = computed(() =>
    site.value && filePath.value && isInside(filePath.value, site.value.root) ? site.value : null,
  );

  return { site, openPageSite };
}
