<script setup lang="ts">
import { useId } from "vue";
import { GTModal } from "@grundtone/vue";
import { useI18n } from "../i18n/useI18n";
import { WINDOW_DIALOG } from "../lib/windowDialog";

withDefaults(
  defineProps<{
    title: string;
    /** Widths from the design, in pixels. */
    width?: 420 | 460 | 520 | 560 | 760;
    /** Selector for what gets focus first. */
    initialFocus?: string;
    /** Only the buttons close it. */
    persistent?: boolean;
  }>(),
  { width: 460, initialFocus: undefined, persistent: false },
);

const emit = defineEmits<{
  close: [];
  submit: [];
}>();

const { t } = useI18n();
const formId = useId();
</script>

<template>
  <!-- Rendered only while open, so every dialog starts from its initial state. -->
  <GTModal
    v-bind="WINDOW_DIALOG"
    open
    size="lg"
    :title="title"
    :close-label="t('modals.close')"
    :initial-focus="initialFocus"
    :persistent="persistent"
    @close="emit('close')"
  >
    <form :id="formId" class="mh-dialog" :data-width="width" @submit.prevent="emit('submit')">
      <slot />
    </form>
    <template v-if="$slots.footer" #footer>
      <slot name="footer" :form="formId" />
    </template>
  </GTModal>
</template>
