<script setup lang="ts">
import { GTCard } from "@grundtone/vue";

defineProps<{
  title: string;
  /** What the close box does. Without it the window has no close box. */
  closeLabel?: string;
}>();

const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <GTCard variant="window" class="mh-window" :title="title">
    <template v-if="closeLabel || $slots.actions" #titlebar>
      <button
        v-if="closeLabel"
        type="button"
        class="mh-window__close"
        :aria-label="closeLabel"
        :title="closeLabel"
        @click="emit('close')"
      />
      <span v-if="$slots.actions" class="mh-window__actions"><slot name="actions" /></span>
    </template>
    <slot />
  </GTCard>
</template>

<style scoped lang="scss">
.mh-window {
  height: 100%;
  min-height: 0;

  :deep(> .gt-card__titlebar) {
    display: grid;
    flex: none;
    grid-template-columns: minmax(max-content, 1fr) minmax(0, auto) minmax(max-content, 1fr);
  }

  // Grundtone puts everything after the title; the close box belongs before it.
  :deep(> .gt-card__titlebar .gt-card__titlebar-actions) {
    display: contents;
  }

  :deep(> .gt-card__titlebar .gt-card__title) {
    grid-row: 1;
    grid-column: 2;
  }

  :deep(> .gt-card__content) {
    flex: 1;
    min-height: 0;
    padding: 0;
  }

  :deep(> .gt-card__content > .gt-card__body) {
    flex: 1;
    min-height: 0;
  }

  &__close {
    position: relative;
    grid-row: 1;
    grid-column: 1;
    width: 14px;
    height: 14px;
    padding: 0;
    border: 1px solid var(--color-border-strong);
    border-radius: 2px;
    background: var(--color-surface);
    cursor: pointer;

    // The box is small; the area that can be clicked is not.
    &::before {
      content: "";
      position: absolute;
      inset: -6px;
    }

    &:hover {
      box-shadow: inset 0 0 0 3px var(--color-surface);
      background: var(--color-border-strong);
    }

    &:focus-visible {
      outline: 2px solid var(--color-focus);
      outline-offset: 2px;
    }
  }

  &__actions {
    display: inline-flex;
    grid-row: 1;
    grid-column: 3;
    justify-self: end;
    background: var(--color-surface);
  }
}
</style>
