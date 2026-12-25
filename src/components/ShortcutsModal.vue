<script setup lang="ts">
import { computed } from "vue";
import { GTKbd } from "@grundtone/vue";
import { buildShortcutGroups } from "../commands/shortcuts";
import type { Command } from "../commands/types";
import { useI18n } from "../i18n/useI18n";
import AppDialog from "./AppDialog.vue";

const props = defineProps<{ commands: readonly Command[] }>();
const emit = defineEmits<{ close: [] }>();

const { t, keyNames } = useI18n();
const groups = computed(() => buildShortcutGroups(props.commands, t));
</script>

<template>
  <AppDialog :title="t('modals.shortcutsTitle')" :width="520" @close="emit('close')">
    <section v-for="group in groups" :key="group.title" class="shortcuts">
      <h3 class="mh-section-label">{{ group.title }}</h3>
      <div v-for="item in group.items" :key="item.id" class="shortcuts__row">
        <span>{{ item.label }}</span>
        <GTKbd :keys="item.keys" :key-names="keyNames()" />
      </div>
    </section>
  </AppDialog>
</template>

<style scoped lang="scss">
.shortcuts {
  & + & {
    margin-top: 14px;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 32px;
    border-bottom: 1px solid var(--color-border-light);
    font-size: 13px;
  }
}
</style>
