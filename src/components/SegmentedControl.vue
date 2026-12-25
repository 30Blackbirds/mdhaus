<script setup lang="ts" generic="T extends string">
import { GTIcon } from "@grundtone/vue";

export interface Segment<V extends string> {
  value: V;
  label: string;
  icon?: string;
  title?: string;
  /** Hide the text, but keep the icon, in a narrow window. */
  collapsible?: boolean;
}

defineProps<{
  label: string;
  segments: Segment<T>[];
}>();

const model = defineModel<T | null>({ required: true });
</script>

<template>
  <div class="mh-segments" role="group" :aria-label="label">
    <button
      v-for="segment in segments"
      :key="segment.value"
      type="button"
      class="mh-segments__item"
      :class="{ 'mh-segments__item--active': segment.value === model }"
      :aria-pressed="segment.value === model"
      :aria-label="segment.label"
      :title="segment.title"
      @click="model = segment.value"
    >
      <GTIcon v-if="segment.icon" :name="segment.icon" size="sm" />
      <span :class="{ 'mh-hide-medium': segment.collapsible }">{{ segment.label }}</span>
    </button>
  </div>
</template>

<style scoped lang="scss">
.mh-segments {
  display: flex;
  flex: none;
  gap: 2px;
  padding: 2px;
  border-radius: var(--radius-md);
  background: var(--color-secondary);

  &__item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--color-text-secondary);
    font: inherit;
    font-size: 13px;
    cursor: pointer;

    &--active {
      background: var(--color-surface-raised);
      color: var(--color-text);
      font-weight: 600;
      box-shadow: var(--shadow-sm);
    }
  }
}
</style>
