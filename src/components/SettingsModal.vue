<script setup lang="ts">
import { computed } from "vue";
import type { ThemeMode } from "@grundtone/core";
import { GTBadge, GTButton, GTSelect, GTToggle, useTheme } from "@grundtone/vue";
import { useCommands } from "../composables/useCommands";
import { useEditorFontSize } from "../composables/useEditorFontSize";
import { useI18n } from "../i18n/useI18n";
import { SUPPORTED_LOCALES, type Locale } from "../i18n/types";
import { AI_APPS, AI_MODES, type AiAppId } from "../lib/aiReference";
import type { AppPreferences } from "../types/preferences";
import { THEME_MODES } from "../types/theme";
import AppDialog from "./AppDialog.vue";
import SegmentedControl from "./SegmentedControl.vue";

const props = defineProps<{
  /** Name of the chosen AI app, also when it was picked by the user. */
  aiAppName: string;
  /** What a reference to the open file looks like. */
  exampleReference: string;
}>();

const emit = defineEmits<{
  close: [];
  "choose-ai-app": [id: AiAppId];
  "show-shortcuts": [];
  "show-guide": [];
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
const AI_MODE_LABELS = { copy: "ai.copyReference", open: "settings.aiOpenApp" } as const;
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
        size="sm"
        :label="t('settings.aiSendTo')"
        :model-value="preferences.aiApp"
        :options="aiApps"
        @update:model-value="emit('choose-ai-app', $event as AiAppId)"
      />
      <div v-if="preferences.aiApp === 'other'" class="settings__row">
        <span class="mh-hint">{{ t("settings.aiOtherHint", { app: props.aiAppName }) }}</span>
        <GTButton size="sm" variant="outlined" type="button" @click="emit('choose-ai-app', 'other')">
          {{ t("settings.aiChooseApp") }}
        </GTButton>
      </div>
      <fieldset>
        <legend>{{ t("settings.aiOnSend", { keys: commands.shortcut("ai.send") }) }}</legend>
        <div class="settings__modes">
          <label v-for="value in AI_MODES" :key="value" class="mh-option">
            <input v-model="preferences.aiMode" type="radio" name="ai-mode" :value="value" />
            {{ t(AI_MODE_LABELS[value]) }}
          </label>
        </div>
      </fieldset>
      <p class="mh-hint mh-hint--small">
        {{ t("settings.aiExample") }} <code>{{ exampleReference }}</code>
        <br />{{ t("settings.aiExampleNote") }}
      </p>
    </section>

    <section class="settings">
      <h3>{{ t("settings.writing") }}</h3>
      <GTToggle v-model="preferences.spellcheck" size="sm" :label="t('settings.spellcheck')" />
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

  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }

  legend {
    margin-bottom: 6px;
    padding: 0;
    font-weight: 500;
  }

  code {
    font-family: var(--font-family-mono);
    color: var(--color-text);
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

  &__modes {
    display: flex;
    gap: 8px;

    .mh-option {
      flex: 1;
      align-items: center;
      margin: 0;
    }
  }

  &__more {
    display: flex;
    gap: 8px;
  }
}
</style>
