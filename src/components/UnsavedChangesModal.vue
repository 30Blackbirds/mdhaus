<script setup lang="ts">
import { GTButton } from "@grundtone/vue";
import { useI18n } from "../i18n/useI18n";
import AppDialog from "./AppDialog.vue";

defineProps<{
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
  <AppDialog
    :title="t('unsavedChanges.title')"
    :width="520"
    initial-focus="[data-save]"
    @close="emit('cancel')"
  >
    <p class="unsaved-changes__text">{{ t("unsavedChanges.body") }}</p>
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
      <GTButton size="sm" data-save :disabled="saving" @click="emit('save')">
        {{ t("unsavedChanges.save") }}
      </GTButton>
    </template>
  </AppDialog>
</template>

<style scoped lang="scss">
.unsaved-changes__text {
  margin: 0;
}

.unsaved-changes__files {
  overflow-y: auto;
  max-height: 30vh;
  margin: 0;
  padding-left: 1.25rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}
</style>
