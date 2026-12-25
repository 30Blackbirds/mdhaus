<script setup lang="ts" generic="T extends string">
export interface Segment<V extends string> {
  value: V;
  label: string;
  title?: string;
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
      :title="segment.title"
      @click="model = segment.value"
    >
      {{ segment.label }}
    </button>
  </div>
</template>

<style scoped lang="scss">
.mh-segments {
  display: flex;
  flex: none;
  gap: 2px;

  &__item {
    height: 28px;
    padding: 0 10px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--color-text-secondary);
    font: inherit;
    font-size: 13px;
    cursor: pointer;

    &:hover {
      color: var(--color-text);
    }

    &--active {
      border-color: var(--color-border-strong);
      background: var(--active);
      color: var(--color-text);
    }
  }
}
</style>
