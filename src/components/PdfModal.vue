<script setup lang="ts">
import { GTButton } from "@grundtone/vue";
import { useI18n } from "../i18n/useI18n";
import AppDialog from "./AppDialog.vue";

const emit = defineEmits<{
  close: [];
  confirm: [];
}>();

const { t } = useI18n();
</script>

<template>
  <AppDialog :title="t('pdf.title')" @close="emit('close')" @submit="emit('confirm')">
    <p class="pdf__text">{{ t("pdf.body") }}</p>
    <template #footer="{ form }">
      <GTButton size="sm" variant="outlined" type="button" @click="emit('close')">{{ t("modals.cancel") }}</GTButton>
      <GTButton size="sm" type="submit" :form="form">{{ t("pdf.open") }}</GTButton>
    </template>
  </AppDialog>
</template>

<style scoped lang="scss">
.pdf__text {
  margin: 0;
}
</style>
