<script setup lang="ts">
/** A line of text with a button at the end, that keeps its width. */
defineSlots<{ default: () => unknown; action: () => unknown }>();
</script>

<template>
  <div class="action-row">
    <span class="action-row__text"><slot /></span>
    <slot name="action" />
  </div>
</template>

<style scoped lang="scss">
.action-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  &__text {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  :deep(.gt-btn) {
    flex: none;
    white-space: nowrap;
  }

  :deep(code) {
    font-family: var(--font-family-mono);
    font-size: 12px;
  }
}
</style>
