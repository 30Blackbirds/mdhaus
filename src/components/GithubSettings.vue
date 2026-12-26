<script setup lang="ts">
import { openUrl } from "@tauri-apps/plugin-opener";
import { GTButton } from "@grundtone/vue";
import { GITHUB_ACCESS_URL, type Github } from "../composables/useGithub";
import { useWindowFocus } from "../composables/useWindowFocus";
import { useI18n } from "../i18n/useI18n";
import ActionRow from "./ActionRow.vue";

const props = defineProps<{ github: Github }>();
const emit = defineEmits<{ connect: [] }>();

const { t } = useI18n();

function accessText(count: number | null) {
  switch (count) {
    case null:
      return t("github.accessLoading");
    case 0:
      return t("github.accessNone");
    case 1:
      return t("github.accessOne");
    default:
      return t("github.accessMany", { count });
  }
}

// The access is chosen in the browser, so look again when the user comes back.
useWindowFocus(() => props.github.refresh());
</script>

<template>
  <template v-if="github.login">
    <ActionRow>
      {{ t("github.connectedAs") }} <strong>{{ github.login }}</strong>
      <template #action>
        <GTButton size="sm" variant="outlined" type="button" @click="github.disconnect">
          {{ t("github.disconnect") }}
        </GTButton>
      </template>
    </ActionRow>
    <ActionRow>
      <span aria-live="polite">{{ github.error ?? accessText(github.repositoryCount) }}</span>
      <template #action>
        <GTButton size="sm" variant="outlined" type="button" @click="openUrl(GITHUB_ACCESS_URL)">
          {{ t("github.chooseRepositories") }}
        </GTButton>
      </template>
    </ActionRow>
    <p class="mh-hint mh-hint--small">{{ t("github.disconnectHint") }}</p>
  </template>
  <ActionRow v-else>
    <span class="mh-hint">{{ t("github.connectHint") }}</span>
    <template #action>
      <GTButton size="sm" type="button" @click="emit('connect')">{{ t("github.connect") }}</GTButton>
    </template>
  </ActionRow>
</template>
