<script setup lang="ts">
import { ref } from "vue";
import { GTButton } from "@grundtone/vue";
import { useI18n } from "../i18n/useI18n";
import AppDialog from "./AppDialog.vue";

/** Asks for one name or path: used to create a folder and to move or rename a file. */
const props = defineProps<{
  title: string;
  label: string;
  confirmLabel: string;
  initialValue: string;
  hint?: string;
  width?: 420 | 460;
}>();

const emit = defineEmits<{
  close: [];
  confirm: [value: string];
}>();

const { t } = useI18n();
const value = ref(props.initialValue);

function submit() {
  const name = value.value.trim();
  if (name) {
    emit("confirm", name);
  }
}
</script>

<template>
  <AppDialog :title="title" :width="width" initial-focus="input" @close="emit('close')" @submit="submit">
    <label class="mh-field">
      <strong>{{ label }}</strong>
      <input
        v-model="value"
        type="text"
        class="gt-input gt-input--sm"
        autocomplete="off"
        spellcheck="false"
        @focus.once="($event.target as HTMLInputElement).select()"
      />
    </label>
    <p v-if="hint" class="mh-hint mh-hint--small">{{ hint }}</p>

    <template #footer="{ form }">
      <GTButton size="sm" variant="outlined" type="button" @click="emit('close')">{{ t("modals.cancel") }}</GTButton>
      <GTButton size="sm" type="submit" :form="form" :disabled="!value.trim()">{{ confirmLabel }}</GTButton>
    </template>
  </AppDialog>
</template>
