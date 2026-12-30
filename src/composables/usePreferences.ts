import { reactive, watch } from "vue";
import { loadPreferences, savePreferences, type AppPreferences } from "../types/preferences";

/** The stored settings. Every change is saved at once. */
export function usePreferences(): AppPreferences {
  const preferences = reactive(loadPreferences());
  watch(preferences, (value) => savePreferences(value));
  return preferences;
}
