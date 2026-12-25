<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { GTIcon } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";
import { buildTreeRows, filterFileTreeByPaths } from "../lib/fileTree";
import { basename, displayFolder, isInside } from "../lib/paths";
import type { SaveState } from "../lib/saveState";
import type { FileTreeNode } from "../types/files";
import type { RecentFileEntry } from "../types/recent";
import ActionMenu, { type MenuSection } from "./ActionMenu.vue";
import SaveLamp from "./SaveLamp.vue";

const props = defineProps<{
  workspaceRoot: string;
  fileTree: FileTreeNode[];
  activePath: string | null;
  loadingPath: string | null;
  saveState: (path: string) => SaveState;
  hasGit: boolean;
  favouritePaths: Record<string, boolean>;
  favourites: string[];
  recentFiles: RecentFileEntry[];
  tag: string | null;
  tagPaths: ReadonlySet<string> | null;
  /** What the "more" menu of a file offers. */
  fileActions: (path: string) => MenuSection[];
}>();

const emit = defineEmits<{
  select: [path: string];
  "open-recent": [entry: RecentFileEntry];
  "clear-tag": [];
}>();

const MAX_RECENT = 3;

const { t } = useI18n();
const commands = useCommands();
const toggled = ref<Record<string, boolean>>({});
const menuPath = ref<string | null>(null);
const list = ref<HTMLElement | null>(null);

const rows = computed(() =>
  buildTreeRows(
    props.tagPaths ? filterFileTreeByPaths(props.fileTree, props.tagPaths) : props.fileTree,
    toggled.value,
  ),
);
const legend = computed<SaveState[]>(() =>
  props.hasGit ? ["committed", "uncommitted", "unsaved"] : ["saved", "unsaved"],
);
const recent = computed(() => props.recentFiles.slice(0, MAX_RECENT));

function toggleFolder(path: string, expanded: boolean) {
  toggled.value = { ...toggled.value, [path]: !expanded };
}

function indent(depth: number, folder: boolean) {
  return { paddingLeft: `${(folder ? 8 : 10) + depth * 14}px` };
}

// Open the folders around the active file, so it is always there to see.
watch(
  () => props.activePath,
  async (path) => {
    if (!path || !isInside(path, props.workspaceRoot)) {
      return;
    }
    const closed = rows.value.filter(
      ({ node, expanded }) => node.kind === "dir" && !expanded && isInside(path, node.path),
    );
    if (closed.length > 0) {
      const next = { ...toggled.value };
      let folder = path.slice(0, path.lastIndexOf("/"));
      while (isInside(folder, props.workspaceRoot)) {
        next[folder] = true;
        folder = folder.slice(0, folder.lastIndexOf("/"));
      }
      toggled.value = next;
    }
    await nextTick();
    list.value
      ?.querySelector(`[data-file-path="${CSS.escape(path)}"]`)
      ?.scrollIntoView?.({ block: "nearest" });
  },
  { immediate: true },
);
</script>

<template>
  <header class="files__header">
    <h2>{{ t("panels.files") }}</h2>
    <button type="button" class="mh-button" :title="commands.hint('file.new')" @click="commands.run('file.new')">
      <GTIcon name="file-plus" size="sm" />{{ t("files.newFileTitle") }}
    </button>
    <button type="button" class="mh-button" @click="commands.run('folder.new')">
      <GTIcon name="folder-plus" size="sm" />{{ t("files.newFolder") }}
    </button>
  </header>

  <div class="files__search">
    <button
      type="button"
      class="mh-button mh-button--bordered"
      :title="commands.hint('document.searchAll')"
      @click="commands.run('document.searchAll')"
    >
      <GTIcon name="search" size="sm" />{{ t("files.search") }}
    </button>
  </div>

  <div v-if="tag" class="files__filter">
    <GTIcon name="tag" size="sm" />
    <span>{{ t("files.filteredBy", { tag }) }}</span>
    <button type="button" class="mh-link" @click="emit('clear-tag')">{{ t("files.clearFilter") }}</button>
  </div>

  <div ref="list" class="files__list">
    <template v-if="!tag">
      <template v-if="favourites.length > 0">
        <h3 class="mh-section-label">{{ t("files.favourites") }}</h3>
        <button
          v-for="path in favourites"
          :key="path"
          type="button"
          class="mh-row"
          :class="{ 'mh-row--active': path === activePath }"
          @click="emit('select', path)"
        >
          <GTIcon name="file-text" size="sm" />
          <span class="mh-row__name">{{ basename(path) }}</span>
        </button>
      </template>

      <template v-if="recent.length > 0">
        <h3 class="mh-section-label">{{ t("files.recentFiles") }}</h3>
        <button
          v-for="entry in recent"
          :key="entry.path"
          type="button"
          class="mh-row files__recent"
          :title="entry.path"
          @click="emit('open-recent', entry)"
        >
          <span class="mh-row__name">{{ basename(entry.path) }}</span>
          <span class="mh-row__detail">{{ displayFolder(entry.path, workspaceRoot) }}</span>
        </button>
      </template>
    </template>

    <h3 class="mh-section-label">{{ basename(workspaceRoot) }}</h3>
    <p v-if="rows.length === 0" class="mh-hint files__empty">
      {{ tag ? t("files.noMatch") : t("files.empty") }}
    </p>

    <ul>
      <li v-for="{ node, depth, expanded, fileCount } in rows" :key="node.path">
        <button
          v-if="node.kind === 'dir'"
          type="button"
          class="mh-row files__folder"
          :style="indent(depth, true)"
          :aria-expanded="expanded"
          @click="toggleFolder(node.path, expanded)"
        >
          <GTIcon :name="expanded ? 'chevron-down' : 'chevron-right'" size="sm" />
          <span class="mh-row__name">{{ node.name }}</span>
          <span class="mh-row__detail">{{ fileCount }}</span>
        </button>

        <div
          v-else
          class="files__file"
          :data-file-path="node.path"
          @contextmenu.prevent="menuPath = node.path"
        >
          <button
            type="button"
            class="mh-row"
            :class="{ 'mh-row--active': node.path === activePath }"
            :style="indent(depth, false)"
            :aria-current="node.path === activePath ? 'true' : undefined"
            :aria-busy="node.path === loadingPath"
            @click="emit('select', node.path)"
          >
            <GTIcon name="file-text" size="sm" />
            <span class="mh-row__name" :title="node.name">{{ node.name }}</span>
            <span v-if="favouritePaths[node.path]" class="files__favourite">{{ t("files.favourite") }}</span>
            <SaveLamp :state="saveState(node.path)" />
          </button>
          <ActionMenu
            class="mh-menu--square files__menu"
            align="right"
            :width="230"
            :open="menuPath === node.path"
            :sections="menuPath === node.path ? fileActions(node.path) : []"
            :name="t('files.moreActions', { name: node.name })"
            @update:open="menuPath = $event ? node.path : null"
          >
            <GTIcon name="more-horizontal" size="sm" :label="t('files.moreActions', { name: node.name })" />
          </ActionMenu>
        </div>
      </li>
    </ul>
  </div>

  <ul class="files__legend" :aria-label="t('saveState.legend')">
    <li v-for="state in legend" :key="state"><SaveLamp :state="state" labelled /></li>
  </ul>
</template>

<style scoped lang="scss">
.files {
  &__header {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 10px 10px 6px 14px;

    h2 {
      flex: 1;
      margin: 0;
      font-size: 13px;
      font-weight: 700;
    }

    .mh-button {
      height: 28px;
      padding: 0 8px;
    }
  }

  &__search {
    padding: 0 10px 8px;

    .mh-button {
      width: 100%;
      background: var(--color-background);
      color: var(--color-text-secondary);
    }
  }

  &__filter {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0 10px 8px;
    padding: 6px 8px 6px 10px;
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-sm);
    background: var(--active);
    font-size: 12px;

    span {
      flex: 1;
    }
  }

  &__list {
    flex: 1;
    min-height: 0;
    padding: 0 6px 12px;
    overflow: auto;

    h3 {
      padding: 12px 8px 4px;

      &:first-child {
        padding-top: 8px;
      }
    }

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      margin: 0;
      padding: 0;

      &::before {
        content: none;
      }
    }
  }

  &__legend {
    display: grid;
    flex: none;
    gap: 4px;
    margin: 0;
    padding: 10px 14px;
    border-top: 1px solid var(--color-border-light);
    color: var(--color-text-secondary);
    font-size: 12px;
    list-style: none;

    li {
      margin: 0;
      padding: 0;

      &::before {
        content: none;
      }
    }
  }

  &__recent {
    padding-left: 30px;
  }

  &__empty {
    padding: 4px 8px;
  }

  &__folder {
    color: var(--color-text-secondary);
  }

  &__file {
    display: flex;
    align-items: center;
  }

  &__menu {
    flex: none;
  }

  &__favourite {
    color: inherit;
    font-size: 11px;
    font-weight: 500;
  }
}
</style>
