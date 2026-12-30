<script setup lang="ts">
import { computed } from "vue";
import { GTButton, GTIcon } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";
import type { LineRange } from "../lib/aiReference";

const props = defineProps<{
  lines: LineRange;
  reference: string;
  /** The AI gets the text instead of the reference. */
  asText: boolean;
  canOpen: boolean;
}>();

const { t } = useI18n();
const commands = useCommands();

const label = computed(() =>
  props.lines.from === props.lines.to
    ? t("ai.line", { line: props.lines.from })
    : t("ai.lines", { from: props.lines.from, to: props.lines.to }),
);
</script>

<template>
  <!-- Pressing a button must not take the focus, or the selection it acts on, from the editor. -->
  <div class="selection" role="toolbar" :aria-label="t('ai.selection')" @mousedown.prevent>
    <span class="selection__lines">{{ label }}</span>
    <code v-if="!asText" class="mh-hide-small">{{ reference }}</code>
    <GTButton v-if="asText" size="sm" variant="outlined" @click="commands.run('ai.copyText')">
      <GTIcon name="copy" size="sm" />{{ t("ai.copyText") }}
    </GTButton>
    <GTButton v-else size="sm" variant="outlined" :title="t('ai.copyReferenceHint')" @click="commands.run('ai.copy')">
      <GTIcon name="copy" size="sm" />{{ t("ai.copyReference") }}
    </GTButton>
    <GTButton v-if="canOpen" size="sm" @click="commands.run('ai.open')">
      <GTIcon name="external-link" size="sm" />{{ commands.label("ai.open") }}
    </GTButton>
  </div>
</template>

<style scoped lang="scss">
.selection {
  position: absolute;
  right: 30px;
  bottom: 30px;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: calc(100% - 60px);
  padding: 6px 6px 6px 12px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-lg);
  background: var(--color-surface-raised);
  box-shadow: var(--shadow-hard);
  font-size: 13px;
  white-space: nowrap;

  &__lines {
    color: var(--color-text-secondary);
  }

  code {
    flex: 0 1 auto;
    min-width: 0;
    max-width: 220px;
    overflow: hidden;
    font-family: var(--font-family-mono);
    font-size: 12px;
    text-overflow: ellipsis;
  }
}
</style>
