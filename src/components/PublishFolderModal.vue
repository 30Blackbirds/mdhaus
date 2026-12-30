<script setup lang="ts">
import { computed } from "vue";
import { GTAlert } from "@grundtone/vue";
import type { SentRepository } from "../composables/useNewRepository";
import { usePublishFolder } from "../composables/usePublishFolder";
import { useI18n } from "../i18n/useI18n";
import NewRepositoryDialog from "./NewRepositoryDialog.vue";

/** Thousands of names would make the dialog slow, and nobody reads them all. */
const MAX_SHOWN = 200;

const props = defineProps<{
  login: string;
  folder: string;
  save: (files: string[]) => Promise<boolean>;
}>();
const emit = defineEmits<{
  close: [];
  published: [repository: SentRepository];
  "signed-out": [];
}>();

const { t } = useI18n();
const { form, content, listError, ready, publish } = usePublishFolder(props.login, props.folder, {
  save: props.save,
  published: (repository) => emit("published", repository),
  signedOut: () => emit("signed-out"),
});

const files = computed(() => content.value?.files ?? []);
const summary = computed(() => {
  if (!content.value) {
    return t("github.publish.reading");
  }
  switch (files.value.length) {
    case 0:
      return t("github.publish.noFiles");
    case 1:
      return t("github.publish.oneFile");
    default:
      return t("github.publish.files", { count: files.value.length });
  }
});
</script>

<template>
  <NewRepositoryDialog
    :form="form"
    :title="t('github.publish.title')"
    :submit-label="t('github.publish.publish')"
    :filling-label="t('github.publish.committing')"
    :ready="ready"
    @close="emit('close')"
    @submit="publish"
  >
    <GTAlert
      v-if="form.visibility === 'public'"
      variant="warning"
      :heading="t('github.publish.publicTitle')"
    >
      {{ t("github.publish.publicText") }}
    </GTAlert>
    <p v-if="listError" class="mh-error" role="alert">{{ listError }}</p>
    <template v-else>
      <p v-if="content?.tooLarge.length" class="mh-error" role="alert">
        {{ t("github.publish.tooLarge", { files: content.tooLarge.join(", ") }) }}
      </p>
      <p class="publish__summary">{{ summary }}</p>
      <!-- Can be scrolled, so the keyboard must be able to reach it. -->
      <ul v-if="files.length" class="mh-file-list publish__files" tabindex="0" :aria-label="summary">
        <li v-for="file in files.slice(0, MAX_SHOWN)" :key="file">{{ file }}</li>
        <li v-if="files.length > MAX_SHOWN">
          {{ t("github.publish.more", { count: files.length - MAX_SHOWN }) }}
        </li>
      </ul>
      <p v-if="content?.hasHistory" class="mh-hint mh-hint--small">
        {{ t("github.publish.history") }}
      </p>
    </template>
  </NewRepositoryDialog>
</template>

<style scoped lang="scss">
.publish {
  &__summary {
    margin: 0;
    font-weight: 600;
  }

  &__files {
    max-height: 170px;
    overflow: auto;
  }
}
</style>
