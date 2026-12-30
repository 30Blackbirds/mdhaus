<script setup lang="ts">
import { GTButton } from "@grundtone/vue";
import { useI18n } from "../i18n/useI18n";
import { basename } from "../lib/paths";
import AppDialog from "./AppDialog.vue";
import DiffView from "./DiffView.vue";

/** The comparison to look at before an answer to a file that has changed on disk. */
defineProps<{
  filePath: string;
  editorContent: string;
  diskContent: string;
}>();

const emit = defineEmits<{ close: [] }>();

const { t } = useI18n();
</script>

<template>
  <AppDialog :title="t('diff.title', { name: basename(filePath) })" :width="760" @close="emit('close')">
    <DiffView
      class="diff-modal__view"
      :file-path="filePath"
      :editor-content="editorContent"
      :disk-content="diskContent"
      :git="null"
      initial-mode="disk"
    />

    <template #footer>
      <GTButton size="sm" variant="outlined" @click="emit('close')">{{ t("modals.close") }}</GTButton>
    </template>
  </AppDialog>
</template>

<style scoped lang="scss">
.diff-modal__view {
  max-height: 60vh;
}
</style>
