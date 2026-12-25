<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { GTCommandPalette, GTKbd, type CommandPaletteItem } from "@grundtone/vue";
import { buildPaletteGroups, paletteItemFilePath, type PaletteFile } from "../commands/palette";
import type { Command } from "../commands/types";
import { useI18n } from "../i18n/useI18n";
import { WINDOW_DIALOG } from "../lib/windowDialog";

const props = defineProps<{
  commands: readonly Command[];
  files: readonly PaletteFile[];
}>();

const emit = defineEmits<{
  run: [command: Command];
  "open-file": [path: string];
}>();

const open = defineModel<boolean>("open", { required: true });
const query = ref("");
const { t, keyNames } = useI18n();

const groups = computed(() =>
  buildPaletteGroups({ commands: props.commands, files: props.files, query: query.value, t }),
);

function findCommand(id: string): Command | undefined {
  return props.commands.find((command) => command.id === id);
}

async function onSelect(item: CommandPaletteItem) {
  // The dialog hands focus back when it closes; a command that moves focus must run after that.
  // The select event comes before the dialog closes itself, so close it here and wait.
  open.value = false;
  await nextTick();

  const path = paletteItemFilePath(item.id);
  if (path !== null) {
    emit("open-file", path);
    return;
  }

  const command = findCommand(item.id);
  if (command) {
    emit("run", command);
  }
}
</script>

<template>
  <GTCommandPalette
    v-bind="WINDOW_DIALOG"
    v-model:open="open"
    v-model:query="query"
    :groups="groups"
    :filter="false"
    :title="t('commands.palette.title')"
    :input-label="t('commands.palette.inputLabel')"
    :placeholder="t('commands.palette.placeholder')"
    :empty-text="t('commands.palette.empty')"
    :move-hint="t('commands.palette.moveHint')"
    :select-hint="t('commands.palette.selectHint')"
    :close-hint="t('commands.palette.closeHint')"
    :close-label="t('modals.close')"
    :key-names="keyNames()"
    search-icon
    @select="onSelect"
  >
    <template #item-trailing="{ item }">
      <GTKbd
        v-if="findCommand(item.id)?.shortcuts"
        :keys="findCommand(item.id)!.shortcuts![0]"
        :key-names="keyNames()"
        size="sm"
      />
    </template>
  </GTCommandPalette>
</template>
