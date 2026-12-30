<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { GTButton } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";
import { diffHunks } from "../lib/lineDiff";
import { basename } from "../lib/paths";
import AppDialog from "./AppDialog.vue";
import SegmentedControl from "./SegmentedControl.vue";

export type DiffCompareMode = "disk" | "head";

const props = defineProps<{
  filePath: string;
  editorContent: string;
  diskContent: string;
  initialMode: DiffCompareMode;
  /** Whether the folder is in a git repository, so there is a HEAD to compare with. */
  hasGit: boolean;
}>();

const emit = defineEmits<{ close: [] }>();

const { t } = useI18n();
const commands = useCommands();

const mode = ref<DiffCompareMode>(props.initialMode);
const headContent = ref<string | null>(null);
const headLoading = ref(false);

const modes = computed(() => [
  { value: "disk" as const, label: t("diff.compareDisk") },
  ...(props.hasGit ? [{ value: "head" as const, label: t("diff.compareHead") }] : []),
]);

watch(
  [() => props.filePath, mode],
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
  if (mode.value === "head" && headLoading.value) {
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

function commit() {
  emit("close");
  commands.run("git.commit");
}
</script>

<template>
  <AppDialog :title="t('diff.title', { name: basename(filePath) })" :width="760" @close="emit('close')">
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

    <template #footer>
      <GTButton size="sm" variant="outlined" @click="emit('close')">{{ t("modals.close") }}</GTButton>
      <GTButton v-if="hasGit" size="sm" :disabled="!commands.isEnabled('git.commit')" @click="commit">
        {{ t("git.commit") }}
      </GTButton>
    </template>
  </AppDialog>
</template>

<style scoped lang="scss">
.diff {
  &__modes {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }

  &__content {
    max-height: 55vh;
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
