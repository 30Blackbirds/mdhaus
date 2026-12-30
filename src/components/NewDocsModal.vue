<script setup lang="ts">
import { GTButton } from "@grundtone/vue";
import { useNewDocsRepository, type NewRepository } from "../composables/useNewDocsRepository";
import { useI18n } from "../i18n/useI18n";
import { DOCS_TEMPLATE_IDS } from "../lib/docsTemplates";
import ActionRow from "./ActionRow.vue";
import NewRepositoryDialog from "./NewRepositoryDialog.vue";

const props = defineProps<{ login: string }>();
const emit = defineEmits<{
  close: [];
  created: [repository: NewRepository];
  "signed-out": [];
}>();

const { t } = useI18n();
const { form, template, files, shownFolder, chooseParent, ready, create } = useNewDocsRepository(
  props.login,
  {
    created: (repository) => emit("created", repository),
    signedOut: () => emit("signed-out"),
  },
);
</script>

<template>
  <NewRepositoryDialog
    :form="form"
    :title="t('github.new.title')"
    :submit-label="t('github.new.create')"
    :filling-label="t('github.new.steps.filling')"
    :ready="ready"
    @close="emit('close')"
    @submit="create"
  >
    <fieldset class="new-docs">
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
        <ul class="mh-file-list" :aria-label="t('github.new.files')">
          <li v-for="file in files" :key="file.path">{{ file.path }}</li>
        </ul>
      </div>
    </fieldset>

    <ActionRow>
      {{ t("github.savedIn") }} <code>{{ shownFolder }}</code>
      <template #action>
        <GTButton size="sm" variant="outlined" type="button" @click="chooseParent">
          {{ t("github.chooseFolder") }}
        </GTButton>
      </template>
    </ActionRow>
    <p v-if="form.problem === 'folderTaken'" class="mh-error" role="alert">
      {{ t("github.new.folderTaken") }}
    </p>
  </NewRepositoryDialog>
</template>

<style scoped lang="scss">
.new-docs {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;

  legend {
    margin-bottom: 6px;
    padding: 0;
    font-weight: 600;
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
}
</style>
