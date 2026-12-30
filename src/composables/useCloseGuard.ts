import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { computed, onMounted, onUnmounted, ref, watch, type Ref } from "vue";

interface UnsavedWork {
  unsavedFiles: Readonly<Ref<string[]>>;
  /** False when something is still unsaved afterwards. */
  saveAllChanges: () => Promise<boolean>;
}

/**
 * Asks before unsaved changes are lost. Rust holds the window open while it knows about unsaved
 * changes, and sends "confirm-close" when the user tries to close it or quit.
 */
export function useCloseGuard({ unsavedFiles, saveAllChanges }: UnsavedWork) {
  const asking = ref(false);
  const saving = ref(false);
  const hasUnsavedChanges = computed(() => unsavedFiles.value.length > 0);

  watch(
    hasUnsavedChanges,
    (unsaved) => void invoke("set_unsaved_changes", { unsaved }).catch(() => undefined),
    { immediate: true, flush: "sync" },
  );

  const close = () => invoke("close_window");

  function cancel() {
    asking.value = false;
  }

  async function discard() {
    asking.value = false;
    await close();
  }

  async function saveAndClose() {
    if (saving.value) {
      return;
    }
    saving.value = true;
    const saved = await saveAllChanges();
    saving.value = false;
    asking.value = false;
    if (saved) {
      await close();
    }
  }

  let stopListening: UnlistenFn | undefined;
  onMounted(async () => {
    stopListening = await listen("confirm-close", () => {
      asking.value = true;
    });
  });
  onUnmounted(() => stopListening?.());

  return { asking, saving, cancel, discard, saveAndClose };
}
