<script setup lang="ts">
import { computed } from "vue";
import { GTButton, GTIcon } from "@grundtone/vue";
import logoDark from "../assets/logo-mark-dark.png";
import logoLight from "../assets/logo-mark-light.png";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";
import { basename, dirname, relativePath } from "../lib/paths";
import type { PaneLayout } from "../types/layout";
import ActionMenu, { type MenuSection } from "./ActionMenu.vue";
import SegmentedControl from "./SegmentedControl.vue";

const props = defineProps<{
  dark: boolean;
  /** Nothing is open: only the logo, the palette and settings are useful. */
  empty: boolean;
  workspaceRoot: string | null;
  branch: string | null;
  filePath: string | null;
  dirty: boolean;
  changedCount: number;
  layout: PaneLayout;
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

const DOCUMENT_SECTIONS: MenuSection[] = [
  { items: ["file.save", "file.saveAs", "file.rename", "file.favourite"] },
  { items: ["file.copyPath", "file.copyFullPath", "ai.send"] },
  { items: ["document.diff", "view.readOnly", "view.focus"] },
  { items: ["file.delete"] },
];

const EXPORT_SECTIONS: MenuSection[] = [
  { items: ["export.print", "export.pdf", "export.html", "export.toc"] },
  { items: ["file.saveAs"] },
];

const fileName = computed(() => (props.filePath ? basename(props.filePath) : ""));
const crumbs = computed(() => {
  const folder = props.filePath ? dirname(relativePath(props.filePath, props.workspaceRoot)) : "";
  return folder.startsWith("/") ? "" : folder.split("/").filter(Boolean).join(" / ");
});

const layout = computed({
  get: () => props.layout,
  set: (value) => commands.run(`view.layout.${value}`),
});

const segments = computed(() => [
  {
    value: "editor" as const,
    label: t("topBar.editor"),
    icon: "pencil",
    title: commands.hint("view.layout.editor", t("layouts.editor")),
    collapsible: true,
  },
  {
    value: "split" as const,
    label: t("topBar.split"),
    title: commands.hint("view.layout.split", t("layouts.split")),
  },
  {
    value: "preview" as const,
    label: t("topBar.preview"),
    icon: "eye",
    title: commands.hint("view.layout.preview", t("layouts.preview")),
    collapsible: true,
  },
]);
</script>

<template>
  <header class="top-bar">
    <div class="top-bar__brand">
      <img :src="dark ? logoDark : logoLight" alt="" width="30" height="27" />
      <span>mdHaus</span>
    </div>

    <template v-if="!empty">
      <ActionMenu
        class="mh-menu--bordered"
        :sections="folderSections"
        :name="t('topBar.folderMenu')"
        :title="t('topBar.folderMenu')"
        :width="280"
      >
        <GTIcon name="folder" size="sm" />
        <span class="top-bar__folder">
          <strong>{{ workspaceRoot ? basename(workspaceRoot) : t("files.noFolder") }}</strong>
          <span v-if="branch" class="top-bar__secondary"> · {{ branch }}</span>
        </span>
        <GTIcon name="chevron-down" size="sm" />
      </ActionMenu>

      <div class="top-bar__document">
        <template v-if="filePath">
          <ActionMenu
            align="center"
            :sections="DOCUMENT_SECTIONS"
            :name="t('topBar.documentMenu')"
            :title="t('topBar.documentMenu')"
          >
            <span v-if="crumbs" class="top-bar__secondary mh-hide-medium">{{ crumbs }} /</span>
            <strong class="top-bar__name">{{ fileName }}</strong>
            <span v-if="dirty" class="mh-unsaved-badge">{{ t("toolbar.unsaved") }}</span>
            <GTIcon name="chevron-down" size="sm" />
          </ActionMenu>
          <button
            type="button"
            class="mh-button mh-button--square"
            :aria-label="t('files.copyPathOf', { name: fileName })"
            :title="commands.hint('file.copyPath')"
            @click="commands.run('file.copyPath')"
          >
            <GTIcon name="copy" size="sm" />
          </button>
        </template>
      </div>
    </template>
    <div v-else class="top-bar__document" />

    <button
      type="button"
      class="mh-button mh-button--bordered top-bar__search"
      :class="{ 'top-bar__search--wide': empty }"
      :aria-label="t('topBar.search')"
      :title="commands.hint('help.palette', t('topBar.search'))"
      @click="commands.run('help.palette')"
    >
      <GTIcon name="search" size="sm" />
      <span :class="{ 'mh-hide-medium': !empty }">{{ t("topBar.search") }}</span>
      <kbd class="mh-kbd">{{ commands.shortcut("help.palette") }}</kbd>
    </button>

    <template v-if="!empty">
      <template v-if="filePath">
        <SegmentedControl v-model="layout" :label="t('topBar.view')" :segments="segments" />

        <GTButton
          v-if="dirty"
          size="sm"
          :title="commands.hint('file.save')"
          @click="commands.run('file.save')"
        >
          {{ t("toolbar.save") }}
        </GTButton>
        <span v-else class="top-bar__saved">
          <GTIcon name="check" size="sm" />{{ t("topBar.saved") }}
        </span>
      </template>

      <GTButton
        v-if="branch"
        size="sm"
        variant="outlined"
        :disabled="!commands.isEnabled('git.commit')"
        :title="commands.hint('git.commit')"
        @click="commands.run('git.commit')"
      >
        {{ t("git.commitCount", { count: changedCount }) }}
      </GTButton>

      <ActionMenu
        v-if="filePath"
        align="right"
        :sections="EXPORT_SECTIONS"
        :name="t('topBar.exportMenu')"
        :title="t('topBar.exportMenu')"
        :width="280"
      >
        <GTIcon name="download" size="sm" />
        <span class="mh-hide-medium">{{ t("topBar.export") }}</span>
        <GTIcon name="chevron-down" size="sm" />
      </ActionMenu>
    </template>

    <button
      type="button"
      class="mh-button"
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
  gap: 8px;
  height: 52px;
  padding: 0 12px 0 14px;
  border-bottom: 1px solid var(--color-border-light);
  background: var(--color-surface);

  &__brand {
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
    padding-right: 6px;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  &__folder {
    overflow: hidden;
    max-width: 240px;
    text-overflow: ellipsis;
  }

  &__document {
    display: flex;
    flex: 1 1 0;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-width: 0;
  }

  &__secondary {
    color: var(--color-text-secondary);
  }

  &__name {
    overflow: hidden;
    line-height: 1.4;
    text-overflow: ellipsis;
  }

  strong {
    font-weight: 600;
  }

  &__search {
    flex: none;
    color: var(--color-text-secondary);

    .mh-kbd {
      margin-left: 8px;
    }

    &--wide {
      min-width: 210px;

      .mh-kbd {
        margin-left: auto;
      }
    }
  }

  &__saved {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 4px;
    padding: 0 6px;
    color: var(--color-success-dark);
    font-size: 13px;
  }

  :deep(.gt-btn) {
    flex: none;
    height: 30px;
  }
}

// The tab and the Save button also show unsaved changes; the file name needs the room more.
@media (max-width: 1100px) {
  .top-bar .mh-unsaved-badge {
    display: none;
  }
}
</style>
