<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { useI18n } from "../i18n/useI18n";
import { diffHunks } from "../lib/lineDiff";
import type { WorkspaceGitInfo } from "../types/git";
import SegmentedControl from "./SegmentedControl.vue";

export type DiffCompareMode = "disk" | "head";

const props = defineProps<{
  filePath: string;
  editorContent: string;
  diskContent: string;
  initialMode: DiffCompareMode;
  /** The repository with the HEAD to compare with. It is a new object after each commit and pull. */
  git: WorkspaceGitInfo | null;
}>();

const { t } = useI18n();

const mode = ref<DiffCompareMode>(props.initialMode);
const headContent = ref<string | null>(null);
const headLoading = ref(false);

const modes = computed(() => [
  { value: "disk" as const, label: t("diff.compareDisk") },
  ...(props.git ? [{ value: "head" as const, label: t("diff.compareHead") }] : []),
]);

watch(
  [() => props.filePath, mode, () => props.git],
  async ([filePath, compareWith]) => {
    if (compareWith !== "head") {
      return;
    }
    headLoading.value = true;
    headContent.value = await invoke<string | null>("read_file_git_head_content", { filePath }).catch(
      () => null,
    );
    headLoading.value = false;
  },
  { immediate: true },
);

const reference = computed(() => (mode.value === "head" ? headContent.value : props.diskContent));
const hunks = computed(() =>
  reference.value === null ? [] : diffHunks(reference.value, props.editorContent),
);
const message = computed(() => {
  if (mode.value === "head" && headLoading.value && headContent.value === null) {
    return t("diff.loadingHead");
  }
  if (reference.value === null) {
    return t("diff.noHeadVersion");
  }
  if (hunks.value.length === 0) {
    return t(mode.value === "head" ? "diff.noChangesHead" : "diff.noChangesDisk");
  }
  return null;
});

const SIGNS = { same: " ", add: "+", remove: "−" } as const;
</script>

<template>
  <div class="diff">
    <div class="diff__modes">
      <span class="mh-hint">{{ t("diff.compareMode") }}</span>
      <SegmentedControl v-model="mode" :label="t('diff.compareMode')" :segments="modes" />
    </div>

    <p v-if="message" class="mh-hint">{{ message }}</p>
    <div v-else class="diff__content">
      <div v-for="(hunk, index) in hunks" :key="index" class="diff__hunk">
        <div v-for="(line, row) in hunk" :key="row" class="diff__line" :class="`diff__line--${line.kind}`">
          <span class="diff__number">{{ line.newLine ?? line.oldLine }}</span>
          <span class="diff__sign">{{ SIGNS[line.kind] }}</span>
          <span class="diff__text">{{ line.text }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.diff {
  display: flex;
  flex-direction: column;
  min-height: 0;

  &__modes {
    display: flex;
    flex: none;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }

  &__content {
    min-height: 0;
    overflow: auto;
    border: 1px solid var(--color-border-light);
    border-radius: var(--radius-lg);
    background: var(--color-background);
    font-family: var(--font-family-mono);
    font-size: 12.5px;
    line-height: 1.7;
  }

  &__hunk + &__hunk {
    border-top: 1px dashed var(--color-border-medium);
  }

  &__line {
    display: flex;
    gap: 8px;
    padding: 0 10px;

    &--add {
      background: var(--diff-add);
    }

    &--remove {
      background: var(--diff-remove);
    }
  }

  &__number {
    flex: none;
    width: 32px;
    color: var(--color-text-secondary);
    text-align: right;
    user-select: none;
  }

  &__sign {
    flex: none;
    width: 8px;
  }

  &__text {
    min-width: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
}
</style>
