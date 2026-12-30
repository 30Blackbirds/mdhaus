<script setup lang="ts">
import { computed } from "vue";
import { GTButton, GTIcon } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";
import { basename, displayFolder } from "../lib/paths";
import type { SaveState } from "../lib/saveState";
import type { GitContributor, WorkspaceGitInfo } from "../types/git";
import SaveLamp from "./SaveLamp.vue";

const props = defineProps<{
  info: WorkspaceGitInfo | null;
  workspaceRoot: string;
  /** Changed since the last commit, or edited but not saved yet. */
  changedFiles: string[];
  /** The file whose changes are shown. */
  active: string | null;
  saveState: (path: string) => SaveState;
  contributors: GitContributor[];
  syncing: "push" | "pull" | null;
}>();

const emit = defineEmits<{
  "open-diff": [path: string];
}>();

const { t } = useI18n();
const commands = useCommands();

const summary = computed(() =>
  props.info ? [props.info.branch, basename(props.workspaceRoot), props.info.remoteName].join(" · ") : "",
);

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1] : "";
  return `${words[0]?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase();
}
</script>

<template>
  <header class="git__header">
    <h2>{{ t("git.changesTitle") }}</h2>
    <p v-if="info" class="mh-hint mh-hint--small">{{ summary }}</p>
  </header>

  <div class="git__body">
    <template v-if="commands.isVisible('git.publish')">
      <p class="git__local">{{ t("github.publish.localTitle") }}</p>
      <p class="mh-hint">{{ t("github.publish.localText") }}</p>
      <GTButton size="sm" @click="commands.run('git.publish')">
        {{ t("github.publish.open") }}
      </GTButton>
    </template>
    <p v-else-if="!info" class="mh-hint">{{ t("git.noRepo") }}</p>

    <template v-else>
      <p v-if="changedFiles.length === 0" class="mh-hint">{{ t("git.allCommitted") }}</p>
      <button
        v-for="path in changedFiles"
        :key="path"
        type="button"
        class="mh-row"
        :class="{ 'mh-row--active': path === active }"
        :aria-current="path === active || undefined"
        :title="t('toolbar.showDiff')"
        @click="emit('open-diff', path)"
      >
        <GTIcon name="file-text" size="sm" />
        <span class="git__file">
          <span class="mh-row__name">{{ basename(path) }}</span>
          <span class="mh-row__detail">{{ displayFolder(path, workspaceRoot) }}</span>
        </span>
        <SaveLamp :state="saveState(path)" />
      </button>

      <GTButton size="sm" :disabled="!commands.isEnabled('git.commit')" @click="commands.run('git.commit')">
        {{ t("git.commitCount", { count: changedFiles.length }) }}…
      </GTButton>
      <div class="git__sync">
        <GTButton
          v-for="action in ['pull', 'push'] as const"
          :key="action"
          size="sm"
          variant="outlined"
          :disabled="syncing !== null"
          :loading="syncing === action"
          @click="commands.run(`git.${action}`)"
        >
          {{ t(`git.${action}`) }}
        </GTButton>
      </div>
      <button
        v-if="commands.isVisible('git.github')"
        type="button"
        class="mh-button git__github"
        @click="commands.run('git.github')"
      >
        <GTIcon name="external-link" size="sm" />{{ t("git.openGitHubShort") }}
      </button>

      <h3 class="mh-section-label">{{ t("git.contributorsTitle") }}</h3>
      <p v-if="contributors.length === 0" class="mh-hint">{{ t("git.contributorsEmpty") }}</p>
      <div v-for="person in contributors" :key="person.name" class="git__person">
        <span class="git__initials" aria-hidden="true">{{ initials(person.name) }}</span>
        <span class="mh-row__name">{{ person.name }}</span>
        <span class="mh-hint mh-hint--small">{{ t("git.commits", { count: person.commitCount }) }}</span>
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss">
.git {
  &__header {
    padding: 10px 14px 6px;

    h2 {
      margin: 0 0 2px;
      font-size: 13px;
      font-weight: 700;
    }
  }

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 6px;
    min-height: 0;
    padding: 4px 10px 12px;
    overflow: auto;

    > * {
      flex: none;
    }

    > .mh-hint {
      margin: 4px;
    }

    > :deep(.gt-btn) {
      margin-top: 6px;
    }

    h3 {
      margin-top: 10px;
    }
  }

  &__local {
    margin: 4px 4px 0;
    font-size: 13px;
    font-weight: 600;
  }

  &__file {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    line-height: 1.3;
  }

  &__sync {
    display: flex;
    gap: 6px;

    > * {
      flex: 1;
    }
  }

  &__github {
    justify-content: center;
  }

  &__person {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
  }

  &__initials {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: var(--radius-full);
    border: 1px solid var(--color-border-strong);
    font-size: 10px;
    font-weight: 700;
  }
}
</style>
