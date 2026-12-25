<script setup lang="ts">
import { GrundtoneThemeProvider } from "@grundtone/vue";
import AppShell from "./components/AppShell.vue";
import { APP_THEME } from "./lib/theme";
</script>

<template>
  <GrundtoneThemeProvider mode="auto" persist-mode :theme="APP_THEME">
    <AppShell />
  </GrundtoneThemeProvider>
</template>
