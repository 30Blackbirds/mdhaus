<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import type { Command } from "../commands/types";
import { useI18n } from "../i18n/useI18n";
import { helpTopics } from "../lib/help";
import { renderMarkdown } from "../lib/markdown";
import AppDialog from "./AppDialog.vue";

const props = defineProps<{ commands: readonly Command[] }>();
const emit = defineEmits<{ close: [] }>();

const { t, locale } = useI18n();
const topics = computed(() => helpTopics(locale.value, props.commands, t));
const chosen = ref(0);
const html = ref("");
const page = ref<HTMLElement | null>(null);

watch(
  () => topics.value[chosen.value]!,
  async (topic) => {
    const rendered = await renderMarkdown(topic.text);
    // Another topic may have been chosen while waiting.
    if (topic === topics.value[chosen.value]) {
      html.value = rendered;
      await nextTick();
      if (page.value) {
        page.value.scrollTop = 0;
      }
    }
  },
  { immediate: true },
);
</script>

<template>
  <AppDialog :title="t('toolbar.instructions')" :width="760" @close="emit('close')">
    <div class="help">
      <nav class="help__topics" :aria-label="t('panels.outline')">
        <button
          v-for="(topic, index) in topics"
          :key="index"
          type="button"
          class="mh-row"
          :class="{ 'mh-row--active': index === chosen }"
          :aria-current="index === chosen ? 'page' : undefined"
          @click="chosen = index"
        >
          {{ topic.title }}
        </button>
      </nav>
      <!-- Focusable, so the arrow keys can scroll it. -->
      <article ref="page" class="help__page" tabindex="0" :aria-label="topics[chosen]!.title">
        <h3>{{ topics[chosen]!.title }}</h3>
        <div class="prose markdown-content" v-html="html" />
      </article>
    </div>
  </AppDialog>
</template>

<style scoped lang="scss">
.help {
  display: grid;
  grid-template-columns: 184px minmax(0, 1fr);
  gap: 20px;
  // The same height for every topic, so the window does not jump.
  height: min(560px, 64vh);

  &__topics {
    display: flex;
    flex-direction: column;
    gap: 2px;
    // Room for the focus ring.
    padding: 3px;
    overflow: auto;
  }

  &__page {
    position: relative;
    padding: 3px 12px 3px 3px;
    overflow: auto;
    overscroll-behavior: contain;
    font-size: 14px;
    line-height: 1.55;

    &:focus-visible {
      outline: 2px solid var(--color-focus);
      outline-offset: -2px;
    }

    h3 {
      margin: 0 0 10px;
      font-size: 18px;
      line-height: 1.3;
    }

    // Grundtone's prose is larger, and its first paragraph larger still.
    :deep(:is(.prose, p, ul, li)) {
      font-size: inherit;
      line-height: inherit;
    }

    :deep(p) {
      margin: 0 0 12px;
    }

    :deep(li) {
      margin-bottom: 6px;
    }
  }
}
</style>
