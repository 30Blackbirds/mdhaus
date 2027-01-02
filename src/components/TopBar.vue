<script setup lang="ts">
import { computed } from "vue";
import { GTIcon } from "@grundtone/vue";
import logoDark from "../assets/logo-mark-dark.png";
import logoLight from "../assets/logo-mark-light.png";
import { useCommands } from "../composables/useCommands";
import type { MenuSection } from "../composables/useMenuSections";
import { useI18n } from "../i18n/useI18n";
import { basename } from "../lib/paths";
import ActionMenu from "./ActionMenu.vue";

const props = defineProps<{
  dark: boolean;
  /** Nothing is open: only the logo, the palette and settings are useful. */
  empty: boolean;
  workspaceRoot: string | null;
  branch: string | null;
  filePath: string | null;
  recentFolders: string[];
}>();

const emit = defineEmits<{
  "open-recent-folder": [path: string];
}>();

const { t } = useI18n();
const commands = useCommands();

const folderSections = computed<MenuSection[]>(() => [
  { items: ["folder.open", "file.open"] },
  {
    label: t("files.recentFolders"),
    items: props.recentFolders
      .filter((path) => path !== props.workspaceRoot)
      .map((path) => ({
        label: basename(path),
        description: path,
        run: () => emit("open-recent-folder", path),
      })),
  },
  { items: ["git.github", "folder.close"] },
]);

const EXPORT_SECTIONS: MenuSection[] = [
  { items: ["export.print", "export.pdf", "export.html", "export.toc"] },
  { items: ["file.saveAs"] },
];
</script>

<template>
  <header class="top-bar">
    <div class="top-bar__brand">
      <img :src="dark ? logoDark : logoLight" alt="" width="24" height="22" />
      <span>mdHaus</span>
    </div>

    <span class="mh-divider" />

    <template v-if="!empty">
      <ActionMenu
        :sections="folderSections"
        :name="t('topBar.folderMenu')"
        :title="t('topBar.folderMenu')"
        :width="280"
      >
        <GTIcon name="folder" size="sm" />
        <span class="top-bar__folder">
          <strong>{{ workspaceRoot ? basename(workspaceRoot) : t("files.noFolder") }}</strong>
          <span v-if="branch" class="top-bar__branch">{{ branch }}</span>
        </span>
        <GTIcon name="chevron-down" size="sm" />
      </ActionMenu>

      <ActionMenu
        v-if="filePath"
        :sections="EXPORT_SECTIONS"
        :name="t('topBar.exportMenu')"
        :title="t('topBar.exportMenu')"
        :width="280"
      >
        <strong>{{ t("topBar.export") }}</strong>
        <GTIcon name="chevron-down" size="sm" />
      </ActionMenu>
    </template>

    <span class="top-bar__spacer" />

    <button
      type="button"
      class="mh-button top-bar__search"
      :aria-label="t('topBar.search')"
      :title="commands.hint('help.palette', t('topBar.search'))"
      @click="commands.run('help.palette')"
    >
      <GTIcon name="search" size="sm" />
      <span class="mh-hide-small">{{ t("topBar.search") }}</span>
      <kbd class="mh-kbd">{{ commands.shortcut("help.palette") }}</kbd>
    </button>
    <button
      type="button"
      class="mh-button mh-button--square"
      :aria-label="t('toolbar.instructions')"
      :title="t('toolbar.instructions')"
      @click="commands.run('help.guide')"
    >
      <GTIcon name="help-circle" size="sm" />
    </button>
    <button
      type="button"
      class="mh-button mh-button--square"
      :aria-label="t('settings.title')"
      :title="commands.hint('settings.open', t('settings.title'))"
      @click="commands.run('settings.open')"
    >
      <GTIcon name="settings" size="sm" />
    </button>
  </header>
</template>

<style scoped lang="scss">
.top-bar {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  height: 36px;
  padding: 0 8px 0 12px;
  border-bottom: 1px solid var(--color-border-strong);
  background: var(--color-surface);

  &__brand {
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
    padding-right: 6px;
    font-size: 14px;
    font-weight: 700;
  }

  &__folder {
    overflow: hidden;
    max-width: 320px;
    text-overflow: ellipsis;
  }

  &__branch {
    margin-left: 8px;
    color: var(--color-text-secondary);
  }

  &__spacer {
    flex: 1;
  }

  strong {
    font-weight: 600;
  }

  &__search {
    flex: none;
    color: var(--color-text-secondary);
  }

  .mh-button,
  :deep(.gt-overflow-menu__trigger) {
    height: 28px;
  }
}
</style>
