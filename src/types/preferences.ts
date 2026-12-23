import { isAiAppId, isAiMode, type AiAppId, type AiMode } from "../lib/aiReference";

export const PREFERENCES_STORAGE_KEY = "open-mdhaus-preferences";

export interface AppPreferences {
  spellcheck: boolean;
  autoBackup: boolean;
  aiApp: AiAppId;
  aiMode: AiMode;
  /** Path of the program picked for "Another app". */
  aiOtherApp: string | null;
}

const DEFAULT_PREFERENCES: AppPreferences = {
  spellcheck: true,
  autoBackup: false,
  aiApp: "claude",
  aiMode: "copy",
  aiOtherApp: null,
};

export function loadPreferences(): AppPreferences {
  try {
    const stored = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!stored) {
      return { ...DEFAULT_PREFERENCES };
    }

    const parsed = JSON.parse(stored) as Partial<AppPreferences>;
    return {
      spellcheck: parsed.spellcheck !== false,
      autoBackup: parsed.autoBackup === true,
      aiApp: isAiAppId(parsed.aiApp) ? parsed.aiApp : DEFAULT_PREFERENCES.aiApp,
      aiMode: isAiMode(parsed.aiMode) ? parsed.aiMode : DEFAULT_PREFERENCES.aiMode,
      aiOtherApp: typeof parsed.aiOtherApp === "string" ? parsed.aiOtherApp : null,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(preferences: Partial<AppPreferences>) {
  const current = loadPreferences();
  localStorage.setItem(
    PREFERENCES_STORAGE_KEY,
    JSON.stringify({ ...current, ...preferences }),
  );
}
