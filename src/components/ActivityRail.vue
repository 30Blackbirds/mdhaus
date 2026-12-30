<script setup lang="ts">
import { GTIcon } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";
import { LEFT_PANELS, type LeftPanel } from "../types/shell";

defineProps<{
  active: LeftPanel | null;
  /** Shown on the icon: files to read, and files to commit. */
  counts: Partial<Record<LeftPanel, number>>;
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
  <nav class="mh-rail" :aria-label="t('panels.left')">
    <button
      v-for="panel in LEFT_PANELS"
      :key="panel"
      type="button"
      class="mh-rail__button"
      :class="{ 'mh-rail__button--active': active === panel }"
      :aria-pressed="active === panel"
      :title="title(panel)"
      @click="emit('toggle', panel)"
    >
      <GTIcon :name="ICONS[panel]" size="sm" />
      <span v-if="counts[panel]" class="rail__count">{{ counts[panel] }}</span>
      {{ t(`panels.${panel}`) }}
    </button>
  </nav>
</template>

<style scoped lang="scss">
.rail__count {
  position: absolute;
  top: -1px;
  right: 2px;
  min-width: 16px;
  padding: 0 3px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 10px;
  font-weight: 700;
  line-height: 14px;
  text-align: center;
}
</style>
