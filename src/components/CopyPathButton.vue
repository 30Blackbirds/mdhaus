<script setup lang="ts">
import { GTIcon } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";

/** Copies the path of the open file; with Option held down, the full path. */
defineProps<{ name: string }>();

const { t } = useI18n();
const commands = useCommands();
</script>

<template>
  <button
    type="button"
    class="mh-button mh-button--square mh-button--small"
    :aria-label="t('files.copyPathOf', { name })"
    :title="t('files.copyPathHint')"
    @click="commands.run($event.altKey ? 'file.copyFullPath' : 'file.copyPath')"
  >
    <GTIcon name="copy" size="sm" />
  </button>
</template>
