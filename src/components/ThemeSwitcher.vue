<script setup lang="ts">
import { computed } from "vue";
import type { ThemeMode } from "@grundtone/core";
import {
  GTOverflowMenu,
  useTheme,
  type OverflowMenuItem,
} from "@grundtone/vue";
import { useI18n } from "../i18n/useI18n";
import { THEME_MODES } from "../types/theme";

const { mode, setMode } = useTheme();
const { t } = useI18n();

const MODE_SYMBOLS: Record<ThemeMode, string> = {
  light: "☀️",
  dark: "🌙",
  auto: "◐",
};

const currentLabel = computed(() => MODE_SYMBOLS[mode.value ?? "auto"]);

const items = computed(() =>
  THEME_MODES.map((value) => ({
    label: t(`themes.${value}`),
    value,
    active: value === (mode.value ?? "auto"),
  })),
);

function onSelect(item: OverflowMenuItem) {
  if (item.value === "light" || item.value === "dark" || item.value === "auto") {
    setMode(item.value);
  }
}
</script>

<template>
  <GTOverflowMenu
    class="theme-switcher"
    :label="currentLabel"
    align="right"
    :items="items"
    :aria-label="t('toolbar.theme')"
    @select="onSelect"
  />
</template>
