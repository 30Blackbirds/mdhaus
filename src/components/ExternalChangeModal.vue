<script setup lang="ts">
import { GTButton } from "@grundtone/vue";
import { useI18n } from "../i18n/useI18n";
import { basename } from "../lib/paths";
import type { ExternalChange } from "../types/workspace";
import AppDialog from "./AppDialog.vue";

defineProps<{ change: ExternalChange }>();

const emit = defineEmits<{
  reload: [];
  keep: [];
  "show-diff": [];
}>();

const { t } = useI18n();
</script>

<template>
  <!-- Esc and the close button keep the text the user wrote; only "reload" drops it. -->
  <AppDialog :title="t('externalChange.title')" @close="emit('keep')">
    <p class="external-change__text">{{ t("externalChange.body", { name: basename(change.path) }) }}</p>
    <template #footer>
      <GTButton size="sm" variant="outlined" @click="emit('show-diff')">{{ t("externalChange.showDiff") }}</GTButton>
      <GTButton size="sm" variant="outlined" @click="emit('keep')">{{ t("externalChange.keep") }}</GTButton>
      <GTButton size="sm" @click="emit('reload')">{{ t("externalChange.reload") }}</GTButton>
    </template>
  </AppDialog>
</template>

<style scoped lang="scss">
.external-change__text {
  margin: 0;
}
</style>
