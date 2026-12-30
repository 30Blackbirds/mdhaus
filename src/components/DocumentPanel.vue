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
const open = defineModel<boolean>("open", { required: true });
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

function choose(name: DocumentTab) {
  if (open.value && tab.value === name) {
    open.value = false;
  } else {
    tab.value = name;
    open.value = true;
  }
}

function title(name: DocumentTab): string {
  return name === "syntax" ? commands.hint("view.syntax", t("panels.syntax")) : t(`panels.${name}`);
}
</script>

<template>
  <aside class="document-panel" :aria-label="t('panels.document')">
    <div v-if="open" class="document-panel__body">
      <h2>{{ t(`panels.${tab}`) }}</h2>
      <template v-if="tab === 'outline'">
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

    <nav class="mh-rail document-panel__rail" :aria-label="t('panels.document')">
      <button
        v-for="name in DOCUMENT_TABS"
        :key="name"
        type="button"
        class="mh-rail__button"
        :class="{ 'mh-rail__button--active': open && tab === name }"
        :aria-pressed="open && tab === name"
        :aria-label="t(`panels.${name}`)"
        :title="title(name)"
        @click="choose(name)"
      >
        <GTIcon :name="ICONS[name]" size="sm" />
      </button>
    </nav>
  </aside>
</template>

<style scoped lang="scss">
.document-panel {
  display: flex;
  flex: none;
  min-height: 0;
  background: var(--color-surface);

  &__rail {
    width: 48px;
    border-left: 1px solid var(--color-border-strong);

    .mh-rail__button {
      width: 36px;
      height: 36px;
      justify-content: center;
      padding: 0;
    }
  }

  &__body {
    width: 264px;
    min-height: 0;
    padding: 14px 10px;
    border-left: 1px solid var(--color-border-strong);
    overflow: auto;

    h2 {
      margin: 0 0 14px 8px;
      font-size: 14px;
      font-weight: 700;
    }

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
