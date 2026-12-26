<script setup lang="ts">
import { computed, ref } from "vue";
import type { ThemeMode } from "@grundtone/core";
import { GTBadge, GTButton, GTSelect, GTToggle, useTheme } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import { useEditorFontSize } from "../composables/useEditorFontSize";
import type { Github } from "../composables/useGithub";
import { useI18n } from "../i18n/useI18n";
import { SUPPORTED_LOCALES, type Locale } from "../i18n/types";
import { AI_APPS, type AiAppId } from "../lib/aiReference";
import type { AppPreferences } from "../types/preferences";
import { THEME_MODES } from "../types/theme";
import AppDialog from "./AppDialog.vue";
import GithubSettings from "./GithubSettings.vue";
import SegmentedControl from "./SegmentedControl.vue";

const props = defineProps<{
  /** Name of the chosen AI app, also when it was picked by the user. */
  aiAppName: string;
  /** What a reference to the open file looks like. */
  exampleReference: string;
  /** Resolves when the choice is made or cancelled. */
  chooseAiApp: (id: AiAppId) => Promise<void>;
  github: Github;
}>();

const emit = defineEmits<{
  close: [];
  "show-shortcuts": [];
  "show-guide": [];
  "connect-github": [];
}>();

const preferences = defineModel<AppPreferences>("preferences", { required: true });

const { t, locale, setLocale } = useI18n();
const commands = useCommands();
const { mode, setMode } = useTheme();
const { fontSize, canDecreaseFontSize, canIncreaseFontSize, decreaseFontSize, increaseFontSize } =
  useEditorFontSize();

const theme = computed({
  get: (): ThemeMode => mode.value ?? "auto",
  set: (value) => setMode(value),
});
const themes = computed(() => THEME_MODES.map((value) => ({ value, label: t(`themes.${value}`) })));
const languages = computed(() =>
  SUPPORTED_LOCALES.map((value) => ({ value, label: t(`languages.${value}`) })),
);
const aiApps = computed(() =>
  AI_APPS.map(({ id, name }) => ({ value: id, label: name ?? t("settings.aiOther") })),
);
// A cancelled choice leaves the select on the wrong app; a new key draws it again.
const aiSelectKey = ref(0);

async function onAiApp(id: AiAppId) {
  await props.chooseAiApp(id);
  aiSelectKey.value += 1;
}

const aiModes = computed(() => [
  { value: "copy" as const, label: t("ai.copyReference") },
  { value: "open" as const, label: t("settings.aiOpenApp") },
]);
</script>

<template>
  <AppDialog :title="t('settings.title')" :width="560" @close="emit('close')">
    <section class="settings">
      <h3>{{ t("settings.appearance") }}</h3>
      <div class="settings__row">
        <span>{{ t("toolbar.theme") }}</span>
        <SegmentedControl v-model="theme" :label="t('toolbar.theme')" :segments="themes" />
      </div>
      <div class="settings__row">
        <span>{{ t("settings.fontSize") }}</span>
        <div class="settings__size">
          <GTButton size="sm" variant="outlined" type="button" :disabled="!canDecreaseFontSize" @click="decreaseFontSize">
            {{ t("settings.smaller") }}
          </GTButton>
          <span aria-live="polite">{{ fontSize }} px</span>
          <GTButton size="sm" variant="outlined" type="button" :disabled="!canIncreaseFontSize" @click="increaseFontSize">
            {{ t("settings.larger") }}
          </GTButton>
        </div>
      </div>
      <GTSelect
        size="sm"
        :label="t('settings.languageLabel')"
        :model-value="locale"
        :options="languages"
        @update:model-value="setLocale($event as Locale)"
      />
    </section>

    <section class="settings">
      <h3>
        {{ t("settings.aiTitle") }} <GTBadge size="sm">{{ t("settings.aiNew") }}</GTBadge>
      </h3>
      <GTSelect
        :key="aiSelectKey"
        size="sm"
        :label="t('settings.aiSendTo')"
        :model-value="preferences.aiApp"
        :options="aiApps"
        @update:model-value="onAiApp($event as AiAppId)"
      />
      <div v-if="preferences.aiApp === 'other'" class="settings__row">
        <span class="mh-hint">{{ t("settings.aiOtherHint", { app: props.aiAppName }) }}</span>
        <GTButton size="sm" variant="outlined" type="button" @click="onAiApp('other')">
          {{ t("settings.aiChooseApp") }}
        </GTButton>
      </div>
      <div class="settings__row">
        <span>{{ t("settings.aiOnSend", { keys: commands.shortcut("ai.send") }) }}</span>
        <SegmentedControl
          v-model="preferences.aiMode"
          :label="t('settings.aiOnSend', { keys: commands.shortcut('ai.send') })"
          :segments="aiModes"
        />
      </div>
      <p class="mh-hint mh-hint--small">
        {{ t("settings.aiExample") }} <code>{{ exampleReference }}</code>
        <br />{{ t("settings.aiExampleNote") }}
      </p>
    </section>

    <section class="settings">
      <h3>{{ t("github.title") }}</h3>
      <GithubSettings :github="github" @connect="emit('connect-github')" />
    </section>

    <section class="settings">
      <h3>{{ t("settings.writing") }}</h3>
      <GTToggle v-model="preferences.spellcheck" size="sm" :label="t('settings.spellcheck')" />
      <GTToggle v-model="preferences.suggestSyntax" size="sm" :label="t('settings.suggestSyntax')" />
      <GTToggle v-model="preferences.autoBackup" size="sm" :label="t('settings.autoBackup')" />
      <p class="mh-hint mh-hint--small">{{ t("settings.autoBackupHint") }}</p>
    </section>

    <div class="settings__more">
      <GTButton size="sm" variant="outlined" type="button" @click="emit('show-shortcuts')">
        {{ t("toolbar.shortcuts") }}
      </GTButton>
      <GTButton size="sm" variant="outlined" type="button" @click="emit('show-guide')">
        {{ t("toolbar.instructions") }}
      </GTButton>
    </div>
  </AppDialog>
</template>

<style scoped lang="scss">
.settings {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 18px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--color-border-light);
  font-size: 13px;

  h3 {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
  }

  code {
    font-family: var(--font-family-mono);
    color: var(--color-text);
  }

  // Switches sit to the right, in line with the other controls.
  :deep(.gt-toggle-field) {
    justify-content: space-between;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  &__size {
    display: flex;
    align-items: center;
    gap: 8px;

    span {
      min-width: 40px;
      text-align: center;
    }
  }

  &__more {
    display: flex;
    gap: 8px;
  }
}
</style>
