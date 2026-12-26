<script setup lang="ts">
import { computed } from "vue";
import { openUrl } from "@tauri-apps/plugin-opener";
import { formatRelativeTime } from "@grundtone/utils";
import { GTAlert, GTBadge, GTButton, GTInput, GTSpinner } from "@grundtone/vue";
import { GITHUB_ACCESS_URL } from "../composables/useGithub";
import {
  useOpenFromGithub,
  type GithubRepository,
  type OpenedRepository,
} from "../composables/useOpenFromGithub";
import { useI18n } from "../i18n/useI18n";
import ActionRow from "./ActionRow.vue";
import AppDialog from "./AppDialog.vue";

const props = defineProps<{ recentFolders: string[] }>();
const emit = defineEmits<{
  close: [];
  opened: [repository: OpenedRepository];
  "signed-out": [];
}>();

const { t, locale } = useI18n();
const {
  repositories,
  found,
  query,
  picked,
  choice,
  shownFolder,
  chooseParent,
  folderTaken,
  cloning,
  error,
  open,
} = useOpenFromGithub(props.recentFolders, {
  opened: (repository) => emit("opened", repository),
  signedOut: () => emit("signed-out"),
});

const emptyText = computed(() => {
  if (!repositories.value) {
    return t("github.accessLoading");
  }
  return repositories.value.length
    ? t("github.open.notFound", { query: query.value.trim() })
    : t("github.accessNone");
});

function note({ folder, pushedAt }: GithubRepository) {
  if (folder) {
    return t("github.open.onThisMac");
  }
  return pushedAt && t("github.open.changed", { when: formatRelativeTime(pushedAt, { locale: locale.value }) });
}

/** Git is writing the folder, so the dialog stays until it is done. */
function close() {
  if (!cloning.value) {
    emit("close");
  }
}
</script>

<template>
  <AppDialog
    :title="t('github.open.title')"
    :width="560"
    initial-focus="input"
    :persistent="cloning"
    @close="close"
    @submit="open"
  >
    <p v-if="cloning && choice" class="from-github__busy" role="status">
      <GTSpinner size="sm" aria-hidden="true" />
      {{ t("github.open.cloning", { name: choice.name }) }}
    </p>

    <div v-else class="from-github">
      <GTAlert
        v-if="error"
        variant="warning"
        :heading="error.about === 'clone' ? t('github.open.failed') : t('github.failedTitle')"
      >
        {{ error.text }}
      </GTAlert>
      <GTInput
        v-model="query"
        size="sm"
        type="search"
        :label="t('github.open.find')"
        autocomplete="off"
        spellcheck="false"
      />
      <div class="from-github__list" role="radiogroup" :aria-label="t('github.open.repositories')">
        <label v-for="repository in found" :key="repository.name" class="mh-option">
          <input v-model="picked" type="radio" name="repository" :value="repository.name" />
          <span class="from-github__name">
            <strong>{{ repository.name }}</strong>
            <span class="mh-hint mh-hint--small">{{ note(repository) }}</span>
          </span>
          <GTBadge size="sm">
            {{ repository.private ? t("github.private") : t("github.public") }}
          </GTBadge>
        </label>
        <p v-if="!found.length && error?.about !== 'list'" class="mh-hint" role="status">
          {{ emptyText }}
        </p>
      </div>
      <ActionRow v-if="choice && !choice.folder">
        {{ t("github.savedIn") }} <code>{{ shownFolder }}</code>
        <template #action>
          <GTButton size="sm" variant="outlined" type="button" @click="chooseParent">
            {{ t("github.chooseFolder") }}
          </GTButton>
        </template>
      </ActionRow>
      <p v-if="folderTaken" class="mh-error" role="alert">{{ t("github.open.folderTaken") }}</p>
      <ActionRow>
        <span class="mh-hint mh-hint--small">{{ t("github.open.missingHint") }}</span>
        <template #action>
          <GTButton size="sm" variant="outlined" type="button" @click="openUrl(GITHUB_ACCESS_URL)">
            {{ t("github.chooseRepositories") }}
          </GTButton>
        </template>
      </ActionRow>
    </div>

    <template v-if="!cloning" #footer="{ form }">
      <GTButton size="sm" variant="outlined" type="button" @click="close">
        {{ t("modals.cancel") }}
      </GTButton>
      <GTButton size="sm" type="submit" :form="form" :disabled="!choice">
        {{ choice?.folder ? t("github.open.openFolder") : t("github.open.clone") }}
      </GTButton>
    </template>
  </AppDialog>
</template>

<style scoped lang="scss">
.from-github {
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-size: 13px;

  p {
    margin: 0;
  }

  &__list {
    max-height: 290px;
    padding: 2px;
    overflow: auto;

    .mh-option {
      align-items: center;
    }
  }

  &__name {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  &__busy {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    padding: 22px 4px;
    font-size: 14px;
  }
}
</style>
