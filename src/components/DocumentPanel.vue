<script setup lang="ts">
import { computed } from "vue";
import { GTIcon } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";
import type { BacklinkEntry } from "../lib/backlinks";
import { extractHeadings } from "../lib/headings";
import { basename, displayFolder } from "../lib/paths";
import { DOCUMENT_TABS, type DocumentTab } from "../types/shell";
import MetadataForm from "./MetadataForm.vue";

const props = defineProps<{
  filePath: string;
  workspaceRoot: string | null;
  source: string;
  readonly: boolean;
  backlinks: BacklinkEntry[];
  backlinksLoading: boolean;
}>();

const emit = defineEmits<{
  "go-to-heading": [id: string];
  "open-file": [path: string];
  "apply-source": [source: string];
  "open-syntax-guide": [];
}>();

const tab = defineModel<DocumentTab>("tab", { required: true });
const { t } = useI18n();
const commands = useCommands();

const ICONS: Record<DocumentTab, string> = {
  outline: "list",
  links: "link",
  metadata: "info-circle",
  syntax: "braces",
};

const headings = computed(() => (tab.value === "outline" ? extractHeadings(props.source) : []));
const fileStem = computed(() => basename(props.filePath).replace(/\.[^.]+$/, ""));

const syntaxExamples = computed(() => [
  { code: t("syntax.headingExample"), note: t("syntax.headingNote") },
  { code: t("syntax.emphasisExample") },
  { code: t("syntax.taskExample"), note: t("syntax.taskNote") },
  { code: t("syntax.wikilinkExample"), note: t("syntax.wikilinkNote") },
  { code: "```mermaid", note: t("syntax.mermaidNote") },
  { code: "$$ \\frac{a}{b} $$", note: t("syntax.mathNote") },
  { code: "---", note: t("syntax.frontMatterNote") },
]);

function moveTab(event: KeyboardEvent, step: number) {
  const index = DOCUMENT_TABS.indexOf(tab.value);
  tab.value = DOCUMENT_TABS[(index + step + DOCUMENT_TABS.length) % DOCUMENT_TABS.length]!;
  const buttons = (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>("[role=tab]");
  buttons[DOCUMENT_TABS.indexOf(tab.value)]?.focus();
}
</script>

<template>
  <aside class="document-panel" :aria-label="t('panels.document')">
    <div
      class="document-panel__tabs"
      role="tablist"
      :aria-label="t('panels.document')"
      @keydown.left.prevent="moveTab($event, -1)"
      @keydown.right.prevent="moveTab($event, 1)"
    >
      <button
        v-for="name in DOCUMENT_TABS"
        :id="`document-tab-${name}`"
        :key="name"
        type="button"
        role="tab"
        class="document-panel__tab"
        :class="{ 'document-panel__tab--active': tab === name }"
        :aria-selected="tab === name"
        aria-controls="document-panel-body"
        :tabindex="tab === name ? 0 : -1"
        :title="name === 'syntax' ? commands.hint('view.syntax', t('panels.syntax')) : undefined"
        @click="tab = name"
      >
        <GTIcon :name="ICONS[name]" size="sm" />{{ t(`panels.${name}`) }}
      </button>
    </div>

    <div
      id="document-panel-body"
      class="document-panel__body"
      role="tabpanel"
      :aria-labelledby="`document-tab-${tab}`"
    >
      <template v-if="tab === 'outline'">
        <h3 class="mh-section-label">{{ t("outline.title") }}</h3>
        <p v-if="headings.length === 0" class="mh-hint">{{ t("outline.empty") }}</p>
        <button
          v-for="heading in headings"
          :key="heading.id"
          type="button"
          class="document-panel__heading"
          :class="`document-panel__heading--${Math.min(heading.level, 3)}`"
          @click="emit('go-to-heading', heading.id)"
        >
          {{ heading.text }}
        </button>
      </template>

      <template v-else-if="tab === 'links'">
        <h3 class="mh-section-label">{{ t("backlinks.title", { count: backlinks.length }) }}</h3>
        <p v-if="backlinks.length === 0" class="mh-hint">
          {{ backlinksLoading ? t("backlinks.loading") : t("backlinks.empty", { name: fileStem }) }}
        </p>
        <button
          v-for="link in backlinks"
          :key="link.path"
          type="button"
          class="mh-row mh-row--stacked document-panel__link"
          @click="emit('open-file', link.path)"
        >
          <span>
            <strong>{{ link.label }}</strong>
            <span class="mh-row__detail"> {{ displayFolder(link.path, workspaceRoot) }}</span>
          </span>
          <span class="mh-hint mh-hint--small">{{ link.line }}</span>
        </button>
      </template>

      <MetadataForm
        v-else-if="tab === 'metadata'"
        :key="filePath"
        :source="source"
        :readonly="readonly"
        @apply="emit('apply-source', $event)"
      />

      <div v-else class="document-panel__syntax">
        <div v-for="example in syntaxExamples" :key="example.code">
          <code>{{ example.code }}</code>
          <p v-if="example.note" class="mh-hint">{{ example.note }}</p>
        </div>
        <button type="button" class="mh-link" @click="emit('open-syntax-guide')">{{ t("syntax.fullGuide") }}</button>
      </div>
    </div>
  </aside>
</template>

<style scoped lang="scss">
.document-panel {
  display: flex;
  flex: none;
  flex-direction: column;
  width: 288px;
  min-height: 0;
  border-left: 1px solid var(--color-border-light);
  background: var(--color-surface);

  &__tabs {
    display: flex;
    flex: none;
    border-bottom: 1px solid var(--color-border-light);
  }

  &__tab {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-width: 0;
    height: 36px;
    padding: 0 2px;
    border: 0;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: var(--color-text-secondary);
    font: inherit;
    font-size: 12px;
    cursor: pointer;

    &--active {
      border-bottom-color: var(--color-primary);
      color: var(--color-primary);
      font-weight: 600;
    }

    &:focus-visible {
      outline: 2px solid var(--color-focus);
      outline-offset: -2px;
    }
  }

  &__body {
    flex: 1;
    min-height: 0;
    padding: 12px;
    overflow: auto;

    h3 {
      margin: 0 0 8px 8px;
    }

    > .mh-hint {
      margin: 8px;
    }

    strong {
      font-weight: 600;
    }
  }

  &__heading {
    display: block;
    width: 100%;
    padding: 5px 8px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--color-text);
    font: inherit;
    font-size: 13px;
    text-align: left;
    overflow-wrap: anywhere;
    cursor: pointer;

    &:hover {
      background: var(--color-surface-alt);
    }

    &:focus-visible {
      outline: 2px solid var(--color-focus);
    }

    &--1 {
      font-weight: 600;
    }

    &--2 {
      padding-left: 22px;
    }

    &--3 {
      padding-left: 36px;
      color: var(--color-text-secondary);
    }
  }

  &__link {
    margin-bottom: 4px;
    padding: 8px;
    border: 1px solid var(--color-border-light);
    background: var(--color-surface-raised);
    overflow-wrap: anywhere;
  }

  &__syntax {
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 13px;

    code {
      font-family: var(--font-family-mono);
      white-space: pre-wrap;
    }
  }
}
</style>
