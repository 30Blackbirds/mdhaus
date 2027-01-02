<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { GTButton, GTIcon } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import type { MenuSection } from "../composables/useMenuSections";
import { useI18n } from "../i18n/useI18n";
import { basename } from "../lib/paths";
import type { SaveState } from "../lib/saveState";
import type { PaneLayout } from "../types/layout";
import ActionMenu from "./ActionMenu.vue";
import CopyPathButton from "./CopyPathButton.vue";
import SaveLamp from "./SaveLamp.vue";
import SegmentedControl from "./SegmentedControl.vue";

const props = defineProps<{
  tabs: string[];
  activePath: string | null;
  saveState: (path: string) => SaveState;
  dirty: boolean;
  /** Null while something else than the document is shown, so that each view can be chosen. */
  layout: PaneLayout | null;
  hasGit: boolean;
  changedCount: number;
}>();

const emit = defineEmits<{
  select: [path: string];
  close: [path: string];
}>();

const { t } = useI18n();
const commands = useCommands();

const DOCUMENT_SECTIONS: MenuSection[] = [
  { items: ["file.save", "file.saveAs", "file.rename", "file.favourite"] },
  { items: ["file.copyPath", "file.copyFullPath", "ai.send"] },
  { items: ["document.diff", "view.readOnly", "view.focus"] },
  { items: ["file.delete"] },
];

const layout = computed({
  get: () => props.layout,
  set: (value) => commands.run(`view.layout.${value}`),
});

const segments = computed(() =>
  (["editor", "split", "preview"] as const).map((value) => ({
    value,
    label: t(`topBar.${value}`),
    title: commands.hint(`view.layout.${value}`, t(`layouts.${value}`)),
  })),
);

const list = ref<HTMLElement | null>(null);

watch(
  () => props.activePath,
  async () => {
    await nextTick();
    list.value?.querySelector("[aria-current]")?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  },
);
</script>

<template>
  <div class="document-bar">
    <nav ref="list" class="document-bar__tabs" :aria-label="t('files.tabs')">
      <div
        v-for="path in tabs"
        :key="path"
        class="document-bar__tab"
        :class="{ 'document-bar__tab--active': path === activePath }"
        @auxclick.middle.prevent="emit('close', path)"
      >
        <button
          type="button"
          class="document-bar__name"
          :aria-current="path === activePath ? 'page' : undefined"
          :title="path"
          @click="emit('select', path)"
        >
          <SaveLamp :state="saveState(path)" />
          <span>{{ basename(path) }}</span>
        </button>
        <template v-if="path === activePath">
          <ActionMenu
            class="mh-menu--square"
            floating
            :sections="DOCUMENT_SECTIONS"
            :name="t('topBar.documentMenu')"
            :title="t('topBar.documentMenu')"
          >
            <GTIcon name="chevron-down" size="sm" :label="t('topBar.documentMenu')" />
          </ActionMenu>
          <CopyPathButton :name="basename(path)" />
        </template>
        <button
          type="button"
          class="mh-button mh-button--square mh-button--small"
          :aria-label="t('files.closeTab', { name: basename(path) })"
          @click="emit('close', path)"
        >
          <GTIcon name="close" size="sm" />
        </button>
      </div>
    </nav>

    <template v-if="activePath">
      <SegmentedControl v-model="layout" :label="t('topBar.view')" :segments="segments" />
      <button
        type="button"
        class="mh-button document-bar__read"
        :title="commands.hint('view.readOnly')"
        @click="commands.run('view.readOnly')"
      >
        <GTIcon name="book-open" size="sm" />{{ t("topBar.read") }}
      </button>
      <span class="mh-divider" />
      <GTButton
        size="sm"
        :disabled="!dirty"
        :title="commands.hint('file.save')"
        @click="commands.run('file.save')"
      >
        {{ t("toolbar.save") }}
      </GTButton>
    </template>
    <GTButton
      v-if="hasGit"
      size="sm"
      variant="outlined"
      :disabled="!commands.isEnabled('git.commit')"
      :title="commands.hint('git.commit')"
      @click="commands.run('git.commit')"
    >
      {{ t("git.commitCount", { count: changedCount }) }}
    </GTButton>
  </div>
</template>

<style scoped lang="scss">
.document-bar {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 12px;
  border-bottom: 1px solid var(--color-border-strong);
  background: var(--color-surface);

  > :deep(.gt-btn) {
    flex: none;
  }

  &__tabs {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 4px;
    min-width: 0;
    height: 100%;
    overflow-x: auto;
    scrollbar-width: none;
  }

  &__tab {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 2px;
    height: 30px;
    padding: 0 3px 0 10px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    color: var(--color-text-secondary);
    font-size: 13px;

    &--active {
      border-color: var(--color-border-strong);
      background: var(--active);
      color: var(--color-text);

      .mh-button {
        color: inherit;
      }
    }
  }

  &__name {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 100%;
    margin-right: 2px;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    white-space: nowrap;
    cursor: pointer;

    &:focus-visible {
      outline: 2px solid var(--color-focus);
      outline-offset: -2px;
    }
  }
}
</style>
