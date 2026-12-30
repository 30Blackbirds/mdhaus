<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { GTButton } from "@grundtone/vue";
import { useI18n } from "../i18n/useI18n";
import { buildDefaultCommitMessage, normalizeDocsCommitMessage } from "../lib/gitCommitMessage";
import { basename } from "../lib/paths";
import AppDialog from "./AppDialog.vue";

export interface CommitConfirmPayload {
  message: string;
  files: string[];
}

const props = defineProps<{
  workspaceLabel: string;
  /** Changed files, relative to the folder. */
  files: string[];
  committing: boolean;
}>();

const emit = defineEmits<{
  close: [];
  confirm: [payload: CommitConfirmPayload];
}>();

const { t } = useI18n();
const selected = ref<string[]>([...props.files]);
const message = ref("");

const normalized = computed(() => normalizeDocsCommitMessage(message.value));
const canCommit = computed(
  () => !props.committing && normalized.value.length > 0 && selected.value.length > 0,
);
const confirmLabel = computed(() => {
  if (props.committing) {
    return t("git.committing");
  }
  return selected.value.length === 1
    ? t("git.commitConfirmOne")
    : t("git.commitConfirm", { count: selected.value.length });
});

watch(
  selected,
  (files) => {
    const scope = files.length === 1 ? basename(files[0]!) : props.workspaceLabel;
    message.value = buildDefaultCommitMessage(scope, files.length);
  },
  { immediate: true },
);

function submit() {
  if (canCommit.value) {
    emit("confirm", { message: normalized.value, files: [...selected.value] });
  }
}
</script>

<template>
  <AppDialog
    :title="t('git.commitTitle')"
    :width="520"
    initial-focus="textarea"
    @close="emit('close')"
    @submit="submit"
  >
    <div class="commit__head">
      <strong>{{ t("git.commitFilesLabel", { count: selected.length }) }}</strong>
      <button
        type="button"
        class="mh-link"
        :disabled="committing || selected.length === files.length"
        @click="selected = [...files]"
      >
        {{ t("git.commitSelectAll") }}
      </button>
      <button
        type="button"
        class="mh-link"
        :disabled="committing || selected.length === 0"
        @click="selected = []"
      >
        {{ t("git.commitDeselectAll") }}
      </button>
    </div>

    <p v-if="files.length === 0" class="mh-hint">{{ t("git.commitNoChanges") }}</p>
    <div v-else class="commit__files">
      <label v-for="file in files" :key="file">
        <input v-model="selected" type="checkbox" :value="file" :disabled="committing" />
        <span>{{ file }}</span>
      </label>
    </div>
    <p v-if="files.length > 0 && selected.length === 0" class="commit__warning">
      {{ t("git.commitNoFilesSelected") }}
    </p>

    <label class="mh-field">
      <strong>{{ t("git.commitMessageLabel") }}</strong>
      <textarea
        v-model="message"
        class="gt-input gt-input--sm"
        rows="3"
        :placeholder="t('git.commitMessagePlaceholder')"
        :disabled="committing"
      />
    </label>
    <p class="mh-hint mh-hint--small">{{ t("git.commitMessageHint") }}</p>

    <template #footer="{ form }">
      <GTButton size="sm" variant="outlined" type="button" :disabled="committing" @click="emit('close')">
        {{ t("modals.cancel") }}
      </GTButton>
      <GTButton size="sm" type="submit" :form="form" :disabled="!canCommit">{{ confirmLabel }}</GTButton>
    </template>
  </AppDialog>
</template>

<style scoped lang="scss">
.commit {
  &__head {
    display: flex;
    gap: 12px;
    margin-bottom: 8px;
    font-size: 13px;

    strong {
      flex: 1;
      font-weight: 600;
    }
  }

  &__files {
    max-height: 240px;
    margin-bottom: 14px;
    overflow: auto;
    border: 1px solid var(--color-border-light);
    border-radius: var(--radius-lg);

    label {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 34px;
      padding: 4px 12px;
      font-family: var(--font-family-mono);
      font-size: 13px;
      overflow-wrap: anywhere;
      cursor: pointer;

      & + label {
        border-top: 1px solid var(--color-border-light);
      }
    }
  }

  &__warning {
    margin: 0 0 12px;
    color: var(--color-error-dark);
    font-size: 13px;
  }
}

textarea {
  resize: vertical;
}
</style>
