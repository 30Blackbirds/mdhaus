<script setup lang="ts">
import { useI18n } from "../i18n/useI18n";
import AppDialog from "./AppDialog.vue";

const emit = defineEmits<{
  close: [];
  "show-shortcuts": [];
}>();

const { t, instructionSections } = useI18n();
</script>

<template>
  <AppDialog :title="t('modals.instructionsTitle')" :width="560" @close="emit('close')">
    <section v-for="section in instructionSections()" :key="section.title" class="guide">
      <h3>{{ section.title }}</h3>
      <p class="mh-hint">{{ section.text }}</p>
    </section>
    <button type="button" class="mh-link" @click="emit('show-shortcuts')">{{ t("modals.showShortcuts") }}</button>
  </AppDialog>
</template>

<style scoped lang="scss">
.guide {
  margin-bottom: 16px;

  h3 {
    margin: 0 0 2px;
    font-size: 14px;
    font-weight: 600;
  }
}
</style>
