<script setup lang="ts">
import { computed } from "vue";
import { openUrl } from "@tauri-apps/plugin-opener";
import { GTAlert, GTButton, GTIcon, GTSpinner } from "@grundtone/vue";
import { GITHUB_DEVICE_URL } from "../composables/useGithub";
import { useGithubLogin } from "../composables/useGithubLogin";
import { useI18n } from "../i18n/useI18n";
import AppDialog from "./AppDialog.vue";

const emit = defineEmits<{
  close: [];
  connected: [login: string];
}>();

const { t } = useI18n();
const { step, code, error, start } = useGithubLogin((login) => emit("connected", login));

const problem = computed(() => {
  switch (step.value) {
    case "expired":
      return { heading: t("github.expiredTitle"), text: t("github.expiredText") };
    case "denied":
      return { heading: t("github.deniedTitle"), text: t("github.deniedText") };
    case "failed":
      return { heading: t("github.failedTitle"), text: error.value };
    default:
      return null;
  }
});

/** Letter by letter, so a screen reader does not try to say it as a word. */
const spokenCode = computed(() => code.value.replace("-", ", ").split("").join(" "));

async function copyAndOpen() {
  try {
    // First thing after the click: WebKit only allows copying as a direct result of one.
    await navigator.clipboard.writeText(code.value);
  } catch {
    // The code is on screen and can be typed.
  }
  step.value = "waiting";
  await openUrl(GITHUB_DEVICE_URL);
}

function submit() {
  if (problem.value) {
    void start();
  } else if (step.value === "code" || step.value === "waiting") {
    void copyAndOpen();
  }
}
</script>

<template>
  <AppDialog :title="t('github.connectTitle')" @close="emit('close')" @submit="submit">
    <GTAlert v-if="problem" variant="warning" :heading="problem.heading">{{ problem.text }}</GTAlert>
    <p v-else-if="step === 'loading'" class="github-connect__wait" role="status">
      <GTSpinner size="sm" aria-hidden="true" />{{ t("github.loadingCode") }}
    </p>
    <template v-else>
      <p class="github-connect__lead">
        {{ step === "code" ? t("github.codeLead") : t("github.waitingLead") }}
      </p>
      <p class="github-connect__code">
        <span aria-hidden="true">{{ code }}</span>
        <span class="sr-only">{{ t("github.codeSpoken", { code: spokenCode }) }}</span>
      </p>
      <p v-if="step === 'waiting'" class="github-connect__wait" role="status">
        <GTSpinner size="sm" aria-hidden="true" />{{ t("github.waiting") }}
      </p>
      <template v-else>
        <h3>{{ t("github.rightsTitle") }}</h3>
        <ul>
          <li><GTIcon name="check" size="sm" />{{ t("github.rightFiles") }}</li>
          <li><GTIcon name="check" size="sm" />{{ t("github.rightCreate") }}</li>
          <li><GTIcon name="alert-triangle" size="sm" />{{ t("github.rightSettings") }}</li>
        </ul>
        <p class="mh-hint mh-hint--small">{{ t("github.keychain") }}</p>
      </template>
    </template>

    <template #footer="{ form }">
      <GTButton size="sm" variant="outlined" type="button" @click="emit('close')">
        {{ t("modals.cancel") }}
      </GTButton>
      <GTButton v-if="problem" size="sm" type="submit" :form="form">{{ t("github.newCode") }}</GTButton>
      <GTButton v-else size="sm" type="submit" :form="form" :disabled="step === 'loading'">
        {{ step === "waiting" ? t("github.openAgain") : t("github.copyAndOpen") }}
      </GTButton>
    </template>
  </AppDialog>
</template>

<style scoped lang="scss">
.github-connect {
  &__lead {
    margin: 0;
  }

  &__code {
    margin: 14px 0;
    padding: 14px;
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    background: var(--color-surface-alt);
    font: 700 30px/1.2 var(--font-family-mono);
    letter-spacing: 0.08em;
    text-align: center;
    user-select: all;
  }

  &__wait {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    font-size: 13px;
  }
}

h3 {
  margin: 0 0 6px;
  font-size: 13px;
  font-weight: 600;
}

ul {
  margin: 0 0 12px;
  padding: 0;
  list-style: none;
  font-size: 13px;
}

li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 0;

  :deep(svg) {
    flex: none;
  }
}
</style>
