<script setup lang="ts">
import { ref } from "vue";
import { GTButton } from "@grundtone/vue";
import { useI18n } from "../i18n/useI18n";
import { FILE_TEMPLATE_IDS, type FileTemplateId } from "../lib/fileTemplates";
import AppDialog from "./AppDialog.vue";

const emit = defineEmits<{
  close: [];
  confirm: [templateId: FileTemplateId];
}>();

const { t } = useI18n();
const selected = ref<FileTemplateId>("blank");
</script>

<template>
  <AppDialog
    :title="t('files.newFileTitle')"
    initial-focus="input:checked"
    @close="emit('close')"
    @submit="emit('confirm', selected)"
  >
    <p class="mh-hint new-file__hint">{{ t("files.newFileHint") }}</p>
    <label v-for="id in FILE_TEMPLATE_IDS" :key="id" class="mh-option">
      <input v-model="selected" type="radio" name="file-template" :value="id" />
      <span>
        <strong>{{ t(`files.templates.${id}.label`) }}</strong>
        <span class="mh-hint mh-hint--small">{{ t(`files.templates.${id}.description`) }}</span>
      </span>
    </label>

    <template #footer="{ form }">
      <GTButton size="sm" variant="outlined" type="button" @click="emit('close')">{{ t("modals.cancel") }}</GTButton>
      <GTButton size="sm" type="submit" :form="form">{{ t("files.newFileConfirm") }}</GTButton>
    </template>
  </AppDialog>
</template>

<style scoped lang="scss">
.new-file__hint {
  margin-bottom: 12px;
}
</style>
