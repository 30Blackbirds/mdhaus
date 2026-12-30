<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import { useI18n } from "../i18n/useI18n";
import type { HelpTopic } from "../lib/help";
import { renderMarkdown, type RenderMarkdownOptions } from "../lib/markdown";
import AppDialog from "./AppDialog.vue";

/** A dialog with a list of topics, and the text of the one that is chosen. */
const props = defineProps<{
  title: string;
  topics: readonly HelpTopic[];
  /** Shown under the title of every topic. */
  note?: string;
  /** The language of the topics, when it is not that of the app. */
  lang?: string;
  render?: RenderMarkdownOptions;
}>();
const emit = defineEmits<{ close: [] }>();

const { t } = useI18n();
const chosen = ref(0);
const html = ref("");
const page = ref<HTMLElement | null>(null);

watch(
  () => props.topics[chosen.value]!,
  async (topic) => {
    const rendered = await renderMarkdown(topic.text, props.render);
    // Another topic may have been chosen while waiting.
    if (topic === props.topics[chosen.value]) {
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
  <AppDialog :title="title" :width="760" @close="emit('close')">
    <div class="topics">
      <nav class="topics__list" :aria-label="t('panels.outline')">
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
      <article ref="page" class="topics__page" tabindex="0" :aria-label="topics[chosen]!.title">
        <h3>{{ topics[chosen]!.title }}</h3>
        <p v-if="note" class="topics__note">{{ note }}</p>
        <div class="prose markdown-content" :lang="lang" v-html="html" />
      </article>
    </div>
  </AppDialog>
</template>

<style scoped lang="scss">
.topics {
  display: grid;
  grid-template-columns: 184px minmax(0, 1fr);
  gap: 20px;
  // The same height for every topic, so the window does not jump.
  height: min(560px, 64vh);

  &__list {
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

    .topics__note {
      margin: -6px 0 12px;
      color: var(--color-text-secondary);
      font-size: 13px;
    }

    // Grundtone's prose is larger, and its first paragraph larger still.
    :deep(:is(.prose, p, ul, li)) {
      font-size: inherit;
      line-height: inherit;
    }

    :deep(p) {
      margin: 0 0 12px;
    }

    // Below the title of the topic.
    :deep(h4) {
      margin: 16px 0 8px;
      font-size: 15px;
      line-height: 1.3;
    }

    :deep(li) {
      margin-bottom: 6px;
    }
  }
}
</style>
