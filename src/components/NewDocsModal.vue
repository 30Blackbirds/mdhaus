<script setup lang="ts">
import { computed } from "vue";
import { openUrl } from "@tauri-apps/plugin-opener";
import { GTAlert, GTButton, GTIcon, GTInput, GTSelect, GTSpinner } from "@grundtone/vue";
import { GITHUB_ACCESS_URL } from "../composables/useGithub";
import { useNewDocsRepository, type NewRepository } from "../composables/useNewDocsRepository";
import { useI18n } from "../i18n/useI18n";
import { DOCS_TEMPLATE_IDS } from "../lib/docsTemplates";
import AppDialog from "./AppDialog.vue";
import SegmentedControl from "./SegmentedControl.vue";

const props = defineProps<{ login: string }>();
const emit = defineEmits<{
  close: [];
  created: [repository: NewRepository];
  "signed-out": [];
}>();

const { t } = useI18n();
const {
  owner,
  owners,
  name,
  slug,
  visibility,
  template,
  files,
  shownFolder,
  chooseParent,
  needsAccess,
  step,
  problem,
  error,
  ready,
  create,
} = useNewDocsRepository(props.login, {
  created: (repository) => emit("created", repository),
  signedOut: () => emit("signed-out"),
});

const STEPS = ["creating", "filling", "sending"] as const;
const progress = computed(() => STEPS.findIndex((one) => one === step.value));
const busy = computed(() => progress.value >= 0);

const ownerOptions = computed(() =>
  owners.value.map((login) => ({
    value: login,
    label: login === props.login ? t("github.new.ownerYou", { login }) : login,
  })),
);
const visibilities = computed(() => [
  { value: "private" as const, label: t("github.new.private") },
  { value: "public" as const, label: t("github.new.public") },
]);
const nameError = computed(() => {
  if (!slug.value) {
    return t("github.new.nameMissing");
  }
  return problem.value === "nameTaken"
    ? t("github.new.nameTaken", { owner: owner.value, name: slug.value })
    : undefined;
});

/** The repository may exist by now, so the dialog stays until it is known how it went. */
function close() {
  if (!busy.value) {
    emit("close");
  }
}
</script>

<template>
  <AppDialog
    :title="t('github.new.title')"
    :width="560"
    initial-focus="input"
    :persistent="busy"
    @close="close"
    @submit="create"
  >
    <ol v-if="busy" class="new-docs__steps" role="status">
      <li
        v-for="(id, index) in STEPS"
        :key="id"
        :class="{ 'new-docs__now': index === progress, 'new-docs__later': index > progress }"
      >
        <GTIcon v-if="index < progress" name="check" size="sm" />
        <GTSpinner v-else-if="index === progress" size="sm" aria-hidden="true" />
        <span v-else class="new-docs__dot" aria-hidden="true" />
        {{ t(`github.new.steps.${id}`) }}
      </li>
    </ol>

    <div v-else class="new-docs">
      <GTAlert v-if="problem === 'failed'" variant="warning" :heading="t('github.new.failed')">
        {{ error }}
      </GTAlert>
      <div class="new-docs__columns">
        <GTSelect v-model="owner" size="sm" :label="t('github.new.owner')" :options="ownerOptions" />
        <GTInput
          v-model="name"
          size="sm"
          :label="t('github.new.name')"
          :error-text="nameError"
          autocomplete="off"
          spellcheck="false"
        />
      </div>

      <GTAlert
        v-if="needsAccess"
        variant="warning"
        :heading="t('github.new.accessTitle', { owner })"
      >
        {{ t("github.new.accessText") }}
        <template #footer>
          <GTButton size="sm" variant="outlined" type="button" @click="openUrl(GITHUB_ACCESS_URL)">
            {{ t("github.new.giveAccess") }}
          </GTButton>
        </template>
      </GTAlert>

      <template v-else>
        <div class="new-docs__row">
          <span>{{ t("github.new.visibility") }}</span>
          <SegmentedControl
            v-model="visibility"
            :label="t('github.new.visibility')"
            :segments="visibilities"
          />
        </div>
        <p class="mh-hint mh-hint--small">
          {{ visibility === "private" ? t("github.new.privateHint") : t("github.new.publicHint") }}
        </p>

        <fieldset>
          <legend>{{ t("github.new.startWith") }}</legend>
          <div class="new-docs__columns">
            <div>
              <label v-for="id in DOCS_TEMPLATE_IDS" :key="id" class="mh-option">
                <input v-model="template" type="radio" name="docs-template" :value="id" />
                <span>
                  <strong>{{ t(`github.new.templates.${id}.label`) }}</strong>
                  <span class="mh-hint mh-hint--small">
                    {{ t(`github.new.templates.${id}.description`) }}
                  </span>
                </span>
              </label>
            </div>
            <ul class="new-docs__files" :aria-label="t('github.new.files')">
              <li v-for="file in files" :key="file.path">{{ file.path }}</li>
            </ul>
          </div>
        </fieldset>

        <div class="new-docs__row">
          <span>{{ t("github.new.savedIn") }} <code>{{ shownFolder }}</code></span>
          <GTButton size="sm" variant="outlined" type="button" @click="chooseParent">
            {{ t("github.new.chooseFolder") }}
          </GTButton>
        </div>
        <p v-if="problem === 'folderTaken'" class="new-docs__error" role="alert">
          {{ t("github.new.folderTaken") }}
        </p>
        <div class="new-docs__row">
          <span class="mh-hint mh-hint--small">{{ t("github.new.organizationHint") }}</span>
          <GTButton size="sm" variant="outlined" type="button" @click="openUrl(GITHUB_ACCESS_URL)">
            {{ t("github.new.giveAccess") }}
          </GTButton>
        </div>
      </template>
    </div>

    <template v-if="!busy" #footer="{ form }">
      <GTButton size="sm" variant="outlined" type="button" @click="close">
        {{ t("modals.cancel") }}
      </GTButton>
      <GTButton size="sm" type="submit" :form="form" :disabled="!ready">
        {{ t("github.new.create") }}
      </GTButton>
    </template>
  </AppDialog>
</template>

<style scoped lang="scss">
.new-docs {
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 13px;

  p {
    margin: 0;
  }

  &__columns {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: start;
    gap: 12px;

    @media (width <= 620px) {
      grid-template-columns: 1fr;
    }
  }

  fieldset {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  legend {
    margin-bottom: 6px;
    padding: 0;
    font-weight: 600;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;

    span {
      min-width: 0;
    }

    :deep(.gt-btn) {
      flex: none;
      white-space: nowrap;
    }
  }

  code {
    font-family: var(--font-family-mono);
    font-size: 12px;
    overflow-wrap: anywhere;
  }

  &__files,
  &__steps {
    margin: 0;
    list-style: none;
  }

  &__files {
    padding: 10px 12px;
    border: 1px solid var(--color-border-light);
    border-radius: var(--radius-lg);
    background: var(--color-surface-alt);
    font: 12px/1.9 var(--font-family-mono);
    overflow-wrap: anywhere;
  }

  &__error {
    color: var(--color-error-dark);
  }

  &__steps {
    padding: 18px 4px;
    font-size: 14px;

    li {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 4px 0;
    }
  }

  &__now {
    font-weight: 600;
  }

  &__later {
    color: var(--color-text-secondary);
  }

  &__dot {
    flex: none;
    width: 16px;
    height: 16px;
    border: 2px solid var(--color-border-light);
    border-radius: 50%;
  }
}
</style>
