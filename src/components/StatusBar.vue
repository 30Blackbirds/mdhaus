<script setup lang="ts">
import { computed } from "vue";
import { formatRelativeTime } from "@grundtone/utils";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";
import { formatDocumentStats, getDocumentStats } from "../lib/documentStats";
import { relativePath } from "../lib/paths";
import type { SaveState } from "../lib/saveState";
import type { FileGitAuthor } from "../types/git";
import SaveLamp from "./SaveLamp.vue";

const props = defineProps<{
  branch: string | null;
  /** The folder has no copy outside this Mac. */
  localOnly: boolean;
  changedCount: number;
  filePath: string | null;
  workspaceRoot: string | null;
  source: string;
  saveState: SaveState | null;
  author: FileGitAuthor | null;
  autoBackup: boolean;
  fontSize: number;
  status: string;
}>();

const { t, locale } = useI18n();
const commands = useCommands();
const stats = computed(() => formatDocumentStats(getDocumentStats(props.source), t));
</script>

<template>
  <footer class="status-bar">
    <SaveLamp v-if="saveState" class="status-bar__state" :state="saveState" labelled />
    <button v-if="branch" type="button" class="mh-link mh-link--quiet" @click="commands.run('git.changes')">
      {{ branch }} · {{ t("git.changedCount", { count: changedCount }) }}
    </button>
    <span v-else-if="localOnly">{{ t("github.publish.localOnly") }}</span>
    <template v-if="filePath">
      <span class="status-bar__path mh-hide-small" :title="filePath">{{ relativePath(filePath, workspaceRoot) }}</span>
      <span>{{ stats }}</span>
      <span v-if="author" class="mh-hide-small">
        {{ t("git.lastAuthor", { name: author.name, when: formatRelativeTime(author.committedAt, { locale }) }) }}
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
  border-top: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: 12px;
  white-space: nowrap;

  &__state {
    color: var(--color-text);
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
