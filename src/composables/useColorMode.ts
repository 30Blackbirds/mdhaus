import { watchEffect } from "vue";
import { useTheme } from "@grundtone/vue";

/** Puts the active mode on <html>, so plain CSS can follow the theme. */
export function useColorMode() {
  const { isDark } = useTheme();
  watchEffect(() => {
    document.documentElement.dataset.colorMode = isDark.value ? "dark" : "light";
  });
  return { isDark };
}
