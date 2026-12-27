<script setup lang="ts">
import { ref } from "vue";
import { GTButton, GTIcon } from "@grundtone/vue";
import logoDark from "../assets/logo-full-dark.png";
import logoLight from "../assets/logo-full-light.png";
import { useCommands } from "../composables/useCommands";
import { useI18n } from "../i18n/useI18n";
import { basename } from "../lib/paths";
import AppWindow from "./AppWindow.vue";

defineProps<{
  dark: boolean;
  recentFolders: string[];
  githubLogin: string | null;
}>();

const emit = defineEmits<{ "open-recent-folder": [path: string] }>();

const GITHUB_CHOICES = [
  {
    command: "folder.newDocs",
    icon: "folder-plus",
    label: "github.new.open",
    hint: "github.new.openHint",
  },
  {
    command: "folder.openFromGithub",
    icon: "download",
    label: "github.open.open",
    hint: "github.open.openHint",
  },
] as const;

const HIDDEN_KEY = "open-mdhaus-getting-started-hidden";

const { t } = useI18n();
const commands = useCommands();
const showSteps = ref(localStorage.getItem(HIDDEN_KEY) !== "true");

function hideSteps() {
  showSteps.value = false;
  localStorage.setItem(HIDDEN_KEY, "true");
}
</script>

<template>
  <div class="start">
    <AppWindow fit-content class="start__window" :title="t('start.title')">
      <div class="start__content">
        <img :src="dark ? logoDark : logoLight" alt="mdHaus" width="200" height="187" />
        <h1>{{ t("start.heading") }}</h1>
        <p class="start__text">{{ t("start.text") }}</p>
        <div class="start__buttons">
          <GTButton @click="commands.run('folder.open')">{{ commands.hint("folder.open") }}</GTButton>
          <GTButton variant="outlined" @click="commands.run('file.open')">{{ commands.hint("file.open") }}</GTButton>
        </div>

        <section>
          <button type="button" class="mh-row start__folder" @click="commands.run('help.example')">
            <GTIcon name="book-open" size="sm" />
            <span class="start__choice">
              <strong>{{ t("start.example") }}</strong>
              <span class="mh-hint mh-hint--small">{{ t("start.exampleHint") }}</span>
            </span>
          </button>
        </section>

        <section>
          <h2 class="start__label">
            {{ t("github.title") }}<template v-if="githubLogin"> · {{ githubLogin }}</template>
          </h2>
          <button
            v-for="choice in GITHUB_CHOICES"
            :key="choice.command"
            type="button"
            class="mh-row start__folder"
            @click="commands.run(choice.command)"
          >
            <GTIcon :name="choice.icon" size="sm" />
            <span class="start__choice">
              <strong>{{ t(choice.label) }}</strong>
              <span class="mh-hint mh-hint--small">{{ t(choice.hint) }}</span>
            </span>
          </button>
        </section>

        <section v-if="recentFolders.length > 0">
          <h2 class="start__label">{{ t("files.recentFolders") }}</h2>
          <button
            v-for="path in recentFolders"
            :key="path"
            type="button"
            class="mh-row start__folder"
            @click="emit('open-recent-folder', path)"
          >
            <GTIcon name="folder" size="sm" />
            <span class="start__folder-name">{{ basename(path) }}</span>
            <span class="mh-row__name start__folder-path">{{ path }}</span>
          </button>
        </section>

        <section v-if="showSteps" class="start__steps">
          <header>
            <strong>{{ t("start.gettingStarted") }}</strong>
            <button
              type="button"
              class="mh-button mh-button--square mh-button--small"
              :aria-label="t('start.hide')"
              @click="hideSteps"
            >
              <GTIcon name="close" size="sm" />
            </button>
          </header>
          <ol>
            <li>{{ t("start.stepFolder") }}</li>
            <li>{{ t("start.stepWrite") }}</li>
            <li>{{ t("start.stepPalette", { keys: commands.shortcut("help.palette") }) }}</li>
          </ol>
        </section>
      </div>
    </AppWindow>
  </div>
</template>

<style scoped lang="scss">
.start {
  display: flex;
  flex: 1;
  min-height: 0;
  padding: 32px;
  overflow: auto;

  &__window {
    width: 100%;
    max-width: 560px;
    // Centred when there is room, and still scrollable from the top when there is not.
    margin: auto;
  }

  &__content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 18px;
    width: 100%;
    padding: 28px 24px;
    text-align: center;
  }

  h1 {
    margin: 0;
    font-size: 22px;
    line-height: 1.2;
  }

  section {
    width: 100%;
    text-align: left;
  }

  &__text {
    margin: 0;
    color: var(--color-text-secondary);
    font-size: 14px;
    line-height: 1.55;
  }

  &__buttons {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
  }

  &__label {
    margin: 8px 0 6px;
    color: var(--color-text-secondary);
    font-size: 13px;
    font-weight: 600;
  }

  &__folder {
    min-height: 44px;
    margin-bottom: 6px;
    padding: 6px 12px;
    border: 1px solid var(--color-border-light);
  }

  &__choice {
    display: flex;
    flex-direction: column;
    min-width: 0;
    white-space: normal;
  }

  &__folder-name {
    flex: none;
  }

  &__folder-path {
    color: var(--color-text-secondary);
    font-size: 12px;
    text-align: right;
  }

  &__steps {
    padding: 14px 16px;
    border: 1px solid var(--color-border-light);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    font-size: 14px;

    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    ol {
      margin: 8px 0 0;
      padding-left: 20px;
      line-height: 1.7;
    }
  }
}
</style>
