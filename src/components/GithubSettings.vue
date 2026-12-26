<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";
import { openUrl } from "@tauri-apps/plugin-opener";
import { GTButton } from "@grundtone/vue";
import { GITHUB_ACCESS_URL, type Github } from "../composables/useGithub";
import { useI18n } from "../i18n/useI18n";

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
const refresh = () => void props.github.refresh();
onMounted(() => {
  refresh();
  window.addEventListener("focus", refresh);
});
onUnmounted(() => window.removeEventListener("focus", refresh));
</script>

<template>
  <template v-if="github.login">
    <div class="github-settings__row">
      <span>{{ t("github.connectedAs") }} <strong>{{ github.login }}</strong></span>
      <GTButton size="sm" variant="outlined" type="button" @click="github.disconnect">
        {{ t("github.disconnect") }}
      </GTButton>
    </div>
    <div class="github-settings__row">
      <span aria-live="polite">{{ github.error ?? accessText(github.repositoryCount) }}</span>
      <GTButton size="sm" variant="outlined" type="button" @click="openUrl(GITHUB_ACCESS_URL)">
        {{ t("github.chooseRepositories") }}
      </GTButton>
    </div>
    <p class="mh-hint mh-hint--small">{{ t("github.disconnectHint") }}</p>
  </template>
  <div v-else class="github-settings__row">
    <span class="mh-hint">{{ t("github.connectHint") }}</span>
    <GTButton size="sm" type="button" @click="emit('connect')">{{ t("github.connect") }}</GTButton>
  </div>
</template>

<style scoped lang="scss">
.github-settings__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  span {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  :deep(.gt-button) {
    flex: none;
  }
}
</style>
