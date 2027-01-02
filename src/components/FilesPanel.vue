<script lang="ts">
/** The pages in the order of the site's sidebar, or the folders on disk. */
export type FilesView = "site" | "folders";
</script>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { GTBadge, GTIcon } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import type { MenuSection } from "../composables/useMenuSections";
import { useI18n } from "../i18n/useI18n";
import { buildTreeRows, filterFileTreeByPaths, flattenMarkdownFiles, foldersAround } from "../lib/fileTree";
import { basename, displayFolder, relativePath } from "../lib/paths";
import type { SaveState } from "../lib/saveState";
import type { DocsSite } from "../lib/vitepress/site";
import type { FileTreeNode } from "../types/files";
import type { RecentFileEntry } from "../types/recent";
import ActionMenu from "./ActionMenu.vue";
import ContextMenu from "./ContextMenu.vue";
import SaveLamp from "./SaveLamp.vue";
import SegmentedControl from "./SegmentedControl.vue";

const props = defineProps<{
  workspaceRoot: string;
  fileTree: FileTreeNode[];
  site: DocsSite | null;
  activePath: string | null;
  loadingPath: string | null;
  saveState: (path: string) => SaveState;
  /** Changed by something other than mdHaus since they were last open. */
  unread: ReadonlySet<string>;
  hasGit: boolean;
  favouritePaths: Record<string, boolean>;
  favourites: string[];
  recentFiles: RecentFileEntry[];
  tag: string | null;
  tagPaths: ReadonlySet<string> | null;
  /** What the "more" menu and a right-click on a file offer. */
  fileActions: (path: string) => MenuSection[];
}>();

const emit = defineEmits<{
  select: [path: string];
  "open-recent": [entry: RecentFileEntry];
  "clear-tag": [];
  "mark-all-read": [];
}>();

/** Null until the user has chosen how to see the files of a VitePress site. */
const chosenView = defineModel<FilesView | null>("view", { required: true });

const MAX_RECENT = 3;

const { t } = useI18n();
const commands = useCommands();
const toggled = ref<Record<string, boolean>>({});
const menuRow = ref<string | null>(null);
/** The file that was right-clicked. */
const pressedPath = ref<string | null>(null);
const list = ref<HTMLElement | null>(null);

const view = computed({
  get: () => chosenView.value ?? (props.site?.folder === props.workspaceRoot ? "site" : "folders"),
  set: (value) => (chosenView.value = value),
});
const pages = computed(() => (view.value === "site" ? props.site?.pages : null) ?? null);
const tree = computed(() => pages.value ?? props.fileTree);
const rows = computed(() =>
  buildTreeRows(
    props.tagPaths ? filterFileTreeByPaths(tree.value, props.tagPaths) : tree.value,
    toggled.value,
    // A sidebar can show the same page twice, so the path alone does not tell the rows apart.
  ).map((row, index) => ({ ...row, key: `${index}:${row.node.path}` })),
);
const legend = computed<SaveState[]>(() =>
  props.hasGit ? ["committed", "uncommitted", "unsaved"] : ["saved", "unsaved"],
);
const recent = computed(() => props.recentFiles.slice(0, MAX_RECENT));

function toggleFolder(path: string, expanded: boolean) {
  toggled.value = { ...toggled.value, [path]: !expanded };
}

const pathOf = (target: HTMLElement) =>
  target.closest<HTMLElement>("[data-file-path]")?.dataset.filePath ?? null;

/** A right-click beside the files offers to make one. */
function contextSections(target: HTMLElement): MenuSection[] {
  const path = pathOf(target);
  return path ? props.fileActions(path) : [{ items: ["file.new", "folder.new"] }];
}

/** A closed folder hides its files, so it says how many of them are unread. */
function unreadInside(folder: FileTreeNode): number {
  return flattenMarkdownFiles(folder.children).filter((path) => props.unread.has(path)).length;
}

function indent(depth: number, folder: boolean) {
  return { paddingLeft: `${(folder ? 8 : 10) + depth * 14}px` };
}

// Open the folders around the active file, so it is always there to see.
watch(
  [() => props.activePath, () => pages.value !== null],
  async ([path]) => {
    if (!path) {
      return;
    }
    const around = foldersAround(tree.value, path);
    if (around.length > 0) {
      toggled.value = { ...toggled.value, ...Object.fromEntries(around.map((folder) => [folder, true])) };
    }
    await nextTick();
    list.value
      ?.querySelector(`li [data-file-path="${CSS.escape(path)}"]`)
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

  <SegmentedControl
    v-if="site?.pages"
    v-model="view"
    class="files__view"
    :label="t('files.view')"
    :segments="[
      { value: 'site', label: t('files.viewSite') },
      { value: 'folders', label: t('files.viewFolders') },
    ]"
  />

  <div v-if="tag" class="files__filter">
    <GTIcon name="tag" size="sm" />
    <span>{{ t("files.filteredBy", { tag }) }}</span>
    <button type="button" class="mh-link" @click="emit('clear-tag')">{{ t("files.clearFilter") }}</button>
  </div>

  <div v-if="unread.size > 0" class="files__unread">
    <span>{{ t("files.unreadCount", { count: unread.size }) }}</span>
    <button type="button" class="mh-link" @click="emit('mark-all-read')">{{ t("files.markAllRead") }}</button>
  </div>

  <div ref="list" class="files__list">
    <ContextMenu
      class="files__context"
      :sections="contextSections"
      :name="pressedPath ? t('files.moreActions', { name: basename(pressedPath) }) : t('panels.files')"
      :width="230"
      @open="pressedPath = pathOf($event)"
      @close="pressedPath = null"
    >
      <template v-if="!tag">
        <template v-if="favourites.length > 0">
          <h3 class="mh-section-label">{{ t("files.favourites") }}</h3>
          <button
            v-for="path in favourites"
            :key="path"
            type="button"
            class="mh-row"
            :class="{ 'mh-row--active': path === activePath, 'mh-row--pressed': path === pressedPath }"
            :data-file-path="path"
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
            :class="{ 'mh-row--pressed': entry.path === pressedPath }"
            :data-file-path="entry.path.startsWith(`${workspaceRoot}/`) ? entry.path : undefined"
            :title="entry.path"
            @click="emit('open-recent', entry)"
          >
            <span class="mh-row__name">{{ basename(entry.path) }}</span>
            <span class="mh-row__detail">{{ displayFolder(entry.path, workspaceRoot) }}</span>
          </button>
        </template>
      </template>

      <h3 v-if="pages" class="mh-section-label">{{ site?.name }} · VitePress</h3>
      <h3 v-else class="mh-section-label">{{ basename(workspaceRoot) }}</h3>
      <p v-if="site?.sidebarUnreadable" class="mh-hint mh-hint--small files__empty">
        {{ t("files.sidebarUnreadable") }}
      </p>
      <p v-if="rows.length === 0" class="mh-hint files__empty">
        {{ tag ? t("files.noMatch") : t("files.empty") }}
      </p>

      <ul>
        <li v-for="{ node, depth, expanded, fileCount, key } in rows" :key="key">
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
            <GTBadge v-if="!expanded && unreadInside(node)" size="sm" variant="info">
              {{ t("files.unreadCount", { count: unreadInside(node) }) }}
            </GTBadge>
            <span class="mh-row__detail">{{ fileCount }}</span>
          </button>

          <p v-else-if="node.missing" class="mh-row files__missing" :style="indent(depth, false)" :title="node.path">
            <GTIcon name="file-text" size="sm" />
            <span class="mh-row__name">{{ node.name }}</span>
            <span class="mh-row__detail">{{ t("files.missingPage") }}</span>
          </p>

          <div
            v-else
            class="files__file"
            :data-file-path="node.path"
          >
            <button
              type="button"
              class="mh-row"
              :class="{ 'mh-row--active': node.path === activePath, 'mh-row--pressed': node.path === pressedPath }"
              :style="indent(depth, false)"
              :aria-current="node.path === activePath ? 'true' : undefined"
              :aria-busy="node.path === loadingPath"
              @click="emit('select', node.path)"
            >
              <GTIcon name="file-text" size="sm" />
              <span class="mh-row__name" :title="relativePath(node.path, workspaceRoot)">{{ node.name }}</span>
              <span v-if="favouritePaths[node.path]" class="files__favourite">{{ t("files.favourite") }}</span>
              <GTBadge v-if="unread.has(node.path)" size="sm" variant="info" :title="t('files.unreadHint')">
                {{ t("files.unread") }}
              </GTBadge>
              <SaveLamp :state="saveState(node.path)" />
            </button>
            <ActionMenu
              class="mh-menu--square files__menu"
              align="right"
              :width="230"
              :open="menuRow === key"
              :sections="menuRow === key ? fileActions(node.path) : []"
              :name="t('files.moreActions', { name: node.name })"
              @update:open="menuRow = $event ? key : null"
            >
              <GTIcon name="more-horizontal" size="sm" :label="t('files.moreActions', { name: node.name })" />
            </ActionMenu>
          </div>
        </li>
      </ul>
    </ContextMenu>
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

  &__view {
    padding: 0 10px 8px;

    :deep(.mh-segments__item) {
      flex: 1;
    }
  }

  &__missing {
    margin: 0;
    color: var(--color-text-secondary);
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

  &__unread {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 14px 6px;
    font-size: 12px;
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

  // Also the empty space below the files can be right-clicked.
  &__context {
    min-height: 100%;
    // A right-click would select a word of the name.
    -webkit-user-select: none;
    user-select: none;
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
