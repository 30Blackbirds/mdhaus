<script setup lang="ts">
import { GTIcon } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";
import { LEFT_PANELS, type LeftPanel } from "../types/shell";

defineProps<{
  active: LeftPanel | null;
  changedCount: number;
}>();

const emit = defineEmits<{
  toggle: [panel: LeftPanel];
}>();

const { t } = useI18n();
const commands = useCommands();

const ICONS: Record<LeftPanel, string> = {
  files: "folder",
  search: "search",
  git: "git-branch",
  tags: "tag",
};

function title(panel: LeftPanel): string {
  return panel === "search" ? commands.hint("document.searchAll") : t(`panels.${panel}`);
}
</script>

<template>
  <nav class="rail" :aria-label="t('panels.left')">
    <button
      v-for="panel in LEFT_PANELS"
      :key="panel"
      type="button"
      class="rail__button"
      :class="{ 'rail__button--active': active === panel }"
      :aria-pressed="active === panel"
      :title="title(panel)"
      @click="emit('toggle', panel)"
    >
      <GTIcon :name="ICONS[panel]" size="sm" />
      <span v-if="panel === 'git' && changedCount" class="rail__count">{{ changedCount }}</span>
      {{ t(`panels.${panel}`) }}
    </button>

    <span class="rail__spacer" />

    <button type="button" class="rail__button" :title="t('toolbar.instructions')" @click="commands.run('help.guide')">
      <GTIcon name="help-circle" size="sm" />
      {{ t("panels.help") }}
    </button>
    <button
      type="button"
      class="rail__button"
      :title="commands.hint('settings.open', t('settings.title'))"
      @click="commands.run('settings.open')"
    >
      <GTIcon name="settings" size="sm" />
      {{ t("panels.settings") }}
    </button>
  </nav>
</template>

<style scoped lang="scss">
.rail {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 64px;
  padding: 8px 0;
  border-right: 1px solid var(--color-border-light);
  background: var(--color-surface);

  &__button {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    width: 56px;
    padding: 8px 0 6px;
    border: 0;
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--color-text-secondary);
    font: inherit;
    font-size: 11px;
    cursor: pointer;

    &:hover {
      background: var(--color-surface-alt);
      color: var(--color-text);
    }

    &--active,
    &--active:hover {
      background: var(--color-surface-alt);
      color: var(--color-primary);
    }

    &:focus-visible {
      outline: 2px solid var(--color-focus);
      outline-offset: 1px;
    }
  }

  &__count {
    position: absolute;
    top: 2px;
    right: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: var(--radius-full);
    background: var(--color-warning);
    // Dark text in both themes: the badge is yellow in both.
    color: #212529;
    font-size: 11px;
    font-weight: 700;
  }

  &__spacer {
    flex: 1;
  }
}
</style>
