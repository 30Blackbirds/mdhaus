<script setup lang="ts">
import { computed } from "vue";
import { openUrl } from "@tauri-apps/plugin-opener";
import { GTAlert, GTButton, GTIcon, GTInput, GTSelect, GTSpinner } from "@grundtone/vue";
import { GITHUB_ACCESS_URL } from "../composables/useGithub";
import { NEW_REPOSITORY_STEPS, type NewRepositoryForm } from "../composables/useNewRepository";
import { useI18n } from "../i18n/useI18n";
import ActionRow from "./ActionRow.vue";
import AppDialog from "./AppDialog.vue";
import SegmentedControl from "./SegmentedControl.vue";

/** The account, name and visibility of a new repository, and how far it has come. */
const props = defineProps<{
  form: NewRepositoryForm;
  title: string;
  submitLabel: string;
  /** What happens on this Mac between creating and sending. */
  fillingLabel: string;
  ready: boolean;
}>();
const emit = defineEmits<{ close: []; submit: [] }>();

const { t } = useI18n();

const owner = computed({
  get: () => props.form.owner,
  set: (value) => Object.assign(props.form, { owner: value }),
});
const name = computed({
  get: () => props.form.name,
  set: (value) => Object.assign(props.form, { name: value }),
});
const visibility = computed({
  get: () => props.form.visibility,
  set: (value) => Object.assign(props.form, { visibility: value }),
});

const progress = computed(() => NEW_REPOSITORY_STEPS.findIndex((one) => one === props.form.step));
const busy = computed(() => progress.value >= 0);
const steps = computed(() => [
  t("github.new.steps.creating"),
  props.fillingLabel,
  t("github.new.steps.sending"),
]);

const ownerOptions = computed(() =>
  props.form.owners.map((login) => ({
    value: login,
    label: login === props.form.login ? t("github.new.ownerYou", { login }) : login,
  })),
);
const visibilities = computed(() => [
  { value: "private" as const, label: t("github.private") },
  { value: "public" as const, label: t("github.public") },
]);
const nameError = computed(() => {
  if (!props.form.slug) {
    return t("github.new.nameMissing");
  }
  return props.form.problem === "nameTaken"
    ? t("github.new.nameTaken", { owner: props.form.owner, name: props.form.slug })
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
    :title="title"
    :width="560"
    initial-focus="input"
    :persistent="busy"
    @close="close"
    @submit="emit('submit')"
  >
    <ol v-if="busy" class="new-repository__steps" role="status">
      <li
        v-for="(label, index) in steps"
        :key="label"
        :class="{
          'new-repository__now': index === progress,
          'new-repository__later': index > progress,
        }"
      >
        <GTIcon v-if="index < progress" name="check" size="sm" />
        <GTSpinner v-else-if="index === progress" size="sm" aria-hidden="true" />
        <span v-else class="new-repository__dot" aria-hidden="true" />
        {{ label }}
      </li>
    </ol>

    <div v-else class="new-repository">
      <GTAlert
        v-if="form.problem === 'failed'"
        variant="warning"
        :heading="t('github.new.failed')"
      >
        {{ form.error }}
      </GTAlert>
      <div class="new-repository__columns">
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
        v-if="form.needsAccess"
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
        <ActionRow>
          {{ t("github.new.visibility") }}
          <template #action>
            <SegmentedControl
              v-model="visibility"
              :label="t('github.new.visibility')"
              :segments="visibilities"
            />
          </template>
        </ActionRow>
        <p class="mh-hint mh-hint--small">
          {{ visibility === "private" ? t("github.new.privateHint") : t("github.new.publicHint") }}
        </p>

        <slot />

        <ActionRow>
          <span class="mh-hint mh-hint--small">{{ t("github.new.organizationHint") }}</span>
          <template #action>
            <GTButton size="sm" variant="outlined" type="button" @click="openUrl(GITHUB_ACCESS_URL)">
              {{ t("github.new.giveAccess") }}
            </GTButton>
          </template>
        </ActionRow>
      </template>
    </div>

    <template v-if="!busy" #footer="{ form: formId }">
      <GTButton size="sm" variant="outlined" type="button" @click="close">
        {{ t("modals.cancel") }}
      </GTButton>
      <GTButton size="sm" type="submit" :form="formId" :disabled="!ready">
        {{ submitLabel }}
      </GTButton>
    </template>
  </AppDialog>
</template>

<style scoped lang="scss">
.new-repository {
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

  &__steps {
    margin: 0;
    padding: 18px 4px;
    font-size: 14px;
    list-style: none;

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
