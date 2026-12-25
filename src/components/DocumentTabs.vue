<script setup lang="ts">
import { GTIcon } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";
import { basename } from "../lib/paths";

defineProps<{
  tabs: string[];
  activePath: string | null;
  dirtyPaths: Record<string, boolean>;
  documentPanelOpen: boolean;
}>();

const emit = defineEmits<{
  select: [path: string];
  close: [path: string];
}>();

const { t } = useI18n();
const commands = useCommands();

function copyPath(event: MouseEvent) {
  commands.run(event.altKey ? "file.copyFullPath" : "file.copyPath");
}
</script>

<template>
  <div class="tabs">
    <nav class="tabs__list" :aria-label="t('files.tabs')">
      <div
        v-for="path in tabs"
        :key="path"
        class="tabs__tab"
        :class="{ 'tabs__tab--active': path === activePath }"
        @auxclick.middle.prevent="emit('close', path)"
      >
        <button
          type="button"
          class="tabs__name"
          :aria-current="path === activePath ? 'page' : undefined"
          :title="path"
          @click="emit('select', path)"
        >
          {{ basename(path) }}
          <span v-if="dirtyPaths[path]" class="mh-dirty-dot" role="img" :aria-label="t('toolbar.unsaved')" />
        </button>
        <button
          v-if="path === activePath"
          type="button"
          class="mh-button mh-button--square mh-button--small"
          :aria-label="t('files.copyPathOf', { name: basename(path) })"
          :title="t('files.copyPathHint')"
          @click="copyPath"
        >
          <GTIcon name="copy" size="xs" />
        </button>
        <button
          type="button"
          class="mh-button mh-button--square mh-button--small"
          :aria-label="t('files.closeTab', { name: basename(path) })"
          @click="emit('close', path)"
        >
          <GTIcon name="close" size="xs" />
        </button>
      </div>
    </nav>
    <button
      v-if="activePath"
      type="button"
      class="mh-button tabs__panel"
      :aria-pressed="documentPanelOpen"
      :aria-label="t('panels.document')"
      :title="commands.hint('view.documentPanel')"
      @click="commands.run('view.documentPanel')"
    >
      <GTIcon name="sliders-horizontal" size="sm" />
      <span class="mh-hide-small">{{ t("panels.document") }}</span>
    </button>
  </div>
</template>

<style scoped lang="scss">
.tabs {
  display: flex;
  flex: none;
  align-items: stretch;
  height: 36px;
  border-bottom: 1px solid var(--color-border-light);
  background: var(--color-surface);

  &__list {
    display: flex;
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }

  &__tab {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 2px;
    padding: 0 4px 0 12px;
    border-right: 1px solid var(--color-border-light);
    color: var(--color-text-secondary);
    font-size: 13px;

    &--active {
      background: var(--color-background);
      color: var(--color-text);
      box-shadow: inset 0 2px 0 var(--color-primary);
    }
  }

  &__name {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 100%;
    margin-right: 4px;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;

    &:focus-visible {
      outline: 2px solid var(--color-focus);
      outline-offset: -2px;
    }
  }

  &__panel {
    flex: none;
    height: 35px;
    border-radius: 0;
  }
}
</style>
