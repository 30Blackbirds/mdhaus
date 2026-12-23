<script setup lang="ts">
import { computed } from "vue";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";
import { formatDocumentStats, getDocumentStats } from "../lib/documentStats";
import { relativePath } from "../lib/paths";
import type { FileGitAuthor } from "../types/git";

const props = defineProps<{
  branch: string | null;
  changedCount: number;
  filePath: string | null;
  workspaceRoot: string | null;
  source: string;
  dirty: boolean;
  author: FileGitAuthor | null;
  autoBackup: boolean;
  fontSize: number;
  status: string;
}>();

const { t } = useI18n();
const commands = useCommands();
const stats = computed(() => formatDocumentStats(getDocumentStats(props.source), t));
</script>

<template>
  <footer class="status-bar">
    <button v-if="branch" type="button" class="mh-link mh-link--quiet" @click="commands.run('git.changes')">
      {{ branch }} · {{ t("git.changedCount", { count: changedCount }) }}
    </button>
    <template v-if="filePath">
      <span class="status-bar__path mh-hide-small" :title="filePath">{{ relativePath(filePath, workspaceRoot) }}</span>
      <strong v-if="dirty">{{ t("toolbar.unsaved") }}</strong>
      <span v-else>{{ t("topBar.saved") }}</span>
      <span>{{ stats }}</span>
      <span
        v-if="author"
        class="mh-hide-small"
        :title="t('git.lastAuthor', { name: author.name, when: author.committedRelative })"
      >
        {{ author.name }}
      </span>
    </template>
    <span class="status-bar__spacer" />
    <span v-if="autoBackup">{{ t("status.autoBackupOn") }}</span>
    <button
      type="button"
      class="mh-link mh-link--quiet"
      :title="t('settings.fontSize')"
      @click="commands.run('settings.open')"
    >
      {{ fontSize }} px
    </button>
    <span class="status-bar__message" role="status" :title="status">{{ status }}</span>
  </footer>
</template>

<style scoped lang="scss">
.status-bar {
  display: flex;
  flex: none;
  align-items: center;
  gap: 14px;
  height: 28px;
  padding: 0 12px;
  overflow: hidden;
  border-top: 1px solid var(--color-border-light);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: 12px;
  white-space: nowrap;

  strong {
    color: var(--color-text);
    font-weight: 600;
  }

  &__path,
  &__message {
    overflow: hidden;
    max-width: 360px;
    text-overflow: ellipsis;
  }

  &__spacer {
    flex: 1;
  }
}
</style>
