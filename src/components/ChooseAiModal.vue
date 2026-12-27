<script setup lang="ts">
import { onMounted, ref } from "vue";
import { GTButton, GTSelect } from "@grundtone/vue";
import type { AiAppChoice } from "../composables/useAiApp";
import { useI18n } from "../i18n/useI18n";
import { isAiAppId } from "../lib/aiReference";
import AppDialog from "./AppDialog.vue";

const props = defineProps<{ ai: AiAppChoice }>();
const emit = defineEmits<{
  close: [];
  chosen: [];
}>();

const { t } = useI18n();
const selected = ref("");

onMounted(props.ai.findInstalled);

async function confirm() {
  if (isAiAppId(selected.value) && (await props.ai.choose(selected.value))) {
    emit("chosen");
  }
}
</script>

<template>
  <AppDialog :title="t('ai.chooseTitle')" initial-focus="select" @close="emit('close')" @submit="confirm">
    <GTSelect
      v-model="selected"
      size="sm"
      :label="t('settings.aiSendTo')"
      :placeholder="t('ai.placeholder')"
      :options="ai.options.value"
    />
    <p class="mh-hint choose-ai__hint">{{ t("ai.chooseHint") }}</p>

    <template #footer="{ form }">
      <GTButton size="sm" variant="outlined" type="button" @click="emit('close')">{{ t("modals.cancel") }}</GTButton>
      <GTButton size="sm" type="submit" :form="form" :disabled="!selected">{{ t("ai.use") }}</GTButton>
    </template>
  </AppDialog>
</template>

<style scoped lang="scss">
.choose-ai__hint {
  margin-top: 12px;
}
</style>
