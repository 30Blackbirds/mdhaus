<script setup lang="ts">
import changelog from "../../CHANGELOG.md?raw";
import { useI18n } from "../i18n/useI18n";
import { newsTopics } from "../lib/news";
import TopicsDialog from "./TopicsDialog.vue";

const emit = defineEmits<{ close: [] }>();

const { t, locale } = useI18n();
const topics = newsTopics(changelog);
// The changelog breaks its lines at a fixed width, and shows `[[` and `$` as they are.
const render = { workspaceFiles: [], currentFilePath: null, site: { math: false } };
</script>

<template>
  <TopicsDialog
    :title="t('toolbar.news')"
    :topics="topics"
    :note="locale === 'en' ? undefined : t('toolbar.newsLanguage')"
    lang="en"
    :render="render"
    @close="emit('close')"
  />
</template>
