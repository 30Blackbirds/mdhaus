<script setup lang="ts">
import { GTButton, GTModal } from "@grundtone/vue";
import { useI18n } from "../i18n/useI18n";

defineProps<{
  open: boolean;
  files: string[];
  saving: boolean;
}>();

const emit = defineEmits<{
  cancel: [];
  discard: [];
  save: [];
}>();

const { t } = useI18n();
</script>

<template>
  <GTModal
    :open="open"
    :title="t('unsavedChanges.title')"
    :close-label="t('unsavedChanges.cancel')"
    initial-focus="[data-save]"
    @close="emit('cancel')"
  >
    <p class="m-0">{{ t("unsavedChanges.body") }}</p>
    <ul class="unsaved-changes__files">
      <li v-for="(file, index) in files" :key="index">{{ file }}</li>
    </ul>
    <template #footer>
      <GTButton size="sm" variant="outlined" :disabled="saving" @click="emit('cancel')">
        {{ t("unsavedChanges.cancel") }}
      </GTButton>
      <GTButton size="sm" variant="outlined" :disabled="saving" @click="emit('discard')">
        {{ t("unsavedChanges.discard") }}
      </GTButton>
      <GTButton size="sm" variant="primary" data-save :disabled="saving" @click="emit('save')">
        {{ t("unsavedChanges.save") }}
      </GTButton>
    </template>
  </GTModal>
</template>

<style scoped lang="scss">
.unsaved-changes__files {
  overflow-y: auto;
  max-height: 30vh;
  margin: 0.75rem 0 0;
  padding-left: 1.25rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}
</style>
