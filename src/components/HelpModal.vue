<script setup lang="ts">
import { computed } from "vue";
import type { Command } from "../commands/types";
import { useI18n } from "../i18n/useI18n";
import { helpTopics } from "../lib/help";
import TopicsDialog from "./TopicsDialog.vue";

const props = defineProps<{ commands: readonly Command[] }>();
const emit = defineEmits<{ close: [] }>();

const { t, locale } = useI18n();
const topics = computed(() => helpTopics(locale.value, props.commands, t));
</script>

<template>
  <TopicsDialog :title="t('toolbar.instructions')" :topics="topics" @close="emit('close')" />
</template>
