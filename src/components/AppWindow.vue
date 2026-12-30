<script setup lang="ts">
import { GTCard } from "@grundtone/vue";
import { WINDOW } from "../lib/window";

defineProps<{
  title: string;
  /** As tall as its content, instead of as tall as the place it stands in. */
  fitContent?: boolean;
  /** What the close box does. Without it the window has no close box. */
  closeLabel?: string;
}>();

const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <GTCard
    v-bind="WINDOW"
    class="mh-window"
    :class="{ 'mh-window--fit': fitContent }"
    :fill="!fitContent"
    :title="title"
    :closable="Boolean(closeLabel)"
    :close-label="closeLabel"
    @close="emit('close')"
  >
    <template v-if="$slots.actions" #titlebar>
      <span class="mh-window__actions"><slot name="actions" /></span>
    </template>
    <slot />
  </GTCard>
</template>

<style scoped lang="scss">
.mh-window--fit :deep(> .gt-card__content) {
  padding: 0;
}

.mh-window__actions {
  display: inline-flex;
  background: var(--color-surface);
}
</style>
