<script setup lang="ts">
import { useI18n } from "../i18n/useI18n";
import type { TagEntry } from "../lib/tags";

defineProps<{
  tags: TagEntry[];
  loading: boolean;
}>();

const emit = defineEmits<{ choose: [tag: string | null] }>();
const active = defineModel<string | null>("active", { required: true });
const { t } = useI18n();

function choose(tag: string) {
  active.value = active.value === tag ? null : tag;
  emit("choose", active.value);
}
</script>

<template>
  <header class="tags__header">
    <h2>{{ t("tags.title") }}</h2>
    <p class="mh-hint mh-hint--small">{{ t("tags.hint") }}</p>
  </header>

  <div class="tags__list">
    <p v-if="tags.length === 0" class="mh-hint">{{ loading ? t("tags.loading") : t("tags.empty") }}</p>
    <button
      v-for="entry in tags"
      :key="entry.tag"
      type="button"
      class="mh-chip"
      :class="{ 'mh-chip--active': active === entry.tag }"
      :aria-pressed="active === entry.tag"
      @click="choose(entry.tag)"
    >
      #{{ entry.tag }}<span class="tags__count">{{ entry.count }}</span>
    </button>
  </div>
</template>

<style scoped lang="scss">
.tags {
  &__header {
    padding: 10px 14px 6px;

    h2 {
      margin: 0 0 2px;
      font-size: 13px;
      font-weight: 700;
    }
  }

  &__list {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    min-height: 0;
    padding: 8px 12px;
    overflow: auto;
  }

  &__count {
    font-size: 11px;
    opacity: 0.8;
  }
}
</style>
