<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useTheme } from "@grundtone/vue";
import { useReadingAid } from "../composables/useReadingAid";
import { renderMarkdown, type RenderMarkdownOptions } from "../lib/markdown";
import { renderMermaidBlocks } from "../lib/mermaidRender";
import { getScrollRatio, setScrollRatio } from "../lib/scrollSync";
import { useI18n } from "../i18n/useI18n";

const props = defineProps<{
  source: string;
  workspaceFiles: string[];
  currentFilePath: string | null;
  site: RenderMarkdownOptions["site"];
  /** Dim everything but the paragraph that is being read. */
  readingAid?: boolean;
}>();

const emit = defineEmits<{
  scroll: [ratio: number];
  "heading-click": [id: string];
  "wikilink-click": [payload: { path: string; heading: string | null }];
  "wikilink-missing": [name: string];
  "link-click": [href: string];
}>();

const { t } = useI18n();
const { mode: themeMode } = useTheme();

const html = ref("");
const loading = ref(false);
const articleRef = ref<HTMLElement | null>(null);
const previewRef = ref<HTMLElement | null>(null);
let ignoreNextScroll = false;

const readingAid = useReadingAid({
  scroller: previewRef,
  article: articleRef,
  enabled: () => props.readingAid,
});

const isEmpty = computed(() => props.source.trim().length === 0);

function applyScrollRatio(ratio: number) {
  if (!previewRef.value) {
    return;
  }

  ignoreNextScroll = true;
  setScrollRatio(previewRef.value, ratio);
}

function onPreviewScroll() {
  if (!previewRef.value || ignoreNextScroll) {
    ignoreNextScroll = false;
    return;
  }

  emit("scroll", getScrollRatio(previewRef.value));
}

defineExpose({
  setScrollRatio: applyScrollRatio,
  scrollToHeading,
  focus: () => previewRef.value?.focus({ preventScroll: true }),
});

onBeforeUnmount(() => {
  previewRef.value?.removeEventListener("scroll", onPreviewScroll);
  colorSchemeMedia?.removeEventListener("change", onVisualThemeChange);
});

let colorSchemeMedia: MediaQueryList | null = null;

async function refreshPreview() {
  loading.value = true;
  try {
    html.value = await renderMarkdown(props.source, {
      workspaceFiles: props.workspaceFiles,
      currentFilePath: props.currentFilePath,
      site: props.site,
    });
  } finally {
    loading.value = false;
  }

  await nextTick();
  if (articleRef.value) {
    await renderMermaidBlocks(articleRef.value);
  }
  readingAid.refresh();
}

function onVisualThemeChange() {
  if (props.source.trim().length === 0) {
    return;
  }

  void refreshPreview();
}

watch(
  () => [props.source, props.workspaceFiles, props.currentFilePath, props.site] as const,
  () => {
    void refreshPreview();
  },
  { immediate: true },
);

watch(themeMode, () => {
  void refreshPreview();
});

onMounted(() => {
  previewRef.value?.addEventListener("scroll", onPreviewScroll, { passive: true });
  colorSchemeMedia = window.matchMedia("(prefers-color-scheme: dark)");
  colorSchemeMedia.addEventListener("change", onVisualThemeChange);
});

function scrollToHeading(id: string) {
  nextTick(() => {
    const heading = articleRef.value?.querySelector(`#${CSS.escape(id)}`);
    if (heading) {
      readingAid.choose(heading);
      heading.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
}

function onHeadingActivate(id: string) {
  scrollToHeading(id);
  emit("heading-click", id);
}

function onArticleClick(event: MouseEvent) {
  const wikilink = (event.target as HTMLElement).closest("a.markdown-wikilink");
  if (wikilink && articleRef.value?.contains(wikilink)) {
    event.preventDefault();
    const path = wikilink.getAttribute("data-wikilink-path");
    if (!path) {
      return;
    }

    const heading = wikilink.getAttribute("data-wikilink-heading");
    emit("wikilink-click", { path, heading: heading && heading.length > 0 ? heading : null });
    return;
  }

  // Followed by the window itself, a link would replace the app and what is not saved.
  const href = (event.target as HTMLElement).closest("a")?.getAttribute("href");
  if (href) {
    event.preventDefault();
    emit("link-click", href);
    return;
  }

  const missing = (event.target as HTMLElement).closest(".markdown-wikilink--missing");
  if (missing) {
    emit("wikilink-missing", missing.textContent ?? "");
    return;
  }

  const heading = (event.target as HTMLElement).closest("h1, h2, h3, h4, h5, h6");
  if (!heading?.id || !articleRef.value?.contains(heading)) {
    return;
  }

  onHeadingActivate(heading.id);
}
</script>

<template>
  <section ref="previewRef" class="markdown-preview" tabindex="-1">
    <p v-if="isEmpty" class="placeholder text-secondary">{{ t("preview.empty") }}</p>
    <p v-else-if="loading" class="placeholder text-secondary">{{ t("preview.rendering") }}</p>
    <article
      v-else
      ref="articleRef"
      class="prose markdown-content markdown-preview__article"
      v-html="html"
      @click="onArticleClick"
    />
  </section>
</template>

<style scoped lang="scss">
.markdown-preview {
  height: 100%;
  outline: none;
  min-height: 0;
  padding: 22px 32px 48px;
  /* Holds hidden parts of the document, which would otherwise make the whole window scroll. */
  position: relative;
  overflow: hidden auto;
  overscroll-behavior: contain;
  background: var(--color-background);
  color: var(--color-text);
}

.markdown-preview__article {
  max-width: 720px;
  margin: 0 auto;
  font-size: 16px;
  line-height: 1.65;

  :deep(> *),
  :deep(> :is(ul, ol) > li) {
    transition: opacity 0.2s ease;
  }

  :deep(.is-dimmed) {
    opacity: 0.3;
  }

  :deep(:is(h1, h2, h3, h4, h5, h6)) {
    cursor: pointer;
  }

  :deep(h1) {
    margin: 0 0 12px;
    font-size: 30px;
    line-height: 1.2;
  }

  :deep(h2) {
    margin: 28px 0 10px;
    font-size: 21px;
    line-height: 1.3;
  }

  :deep(h3) {
    margin: 22px 0 8px;
    font-size: 18px;
    line-height: 1.35;
  }

  :deep(p) {
    margin: 0 0 12px;
  }

  :deep(.mermaid-diagram) {
    padding: 16px;
    border: 1px solid var(--color-border-light);
    border-radius: var(--radius-lg);
  }

  :deep(blockquote) {
    margin: 16px 0;
    padding: 0 20px;
    border: 0;
    background: none;
    color: var(--color-text-secondary);
    font-style: italic;
  }
}

.placeholder {
  max-width: 720px;
  margin: 0 auto;
  font-size: 15px;
}
</style>
