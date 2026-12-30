import { computed, readonly, ref } from "vue";
import {
  clampEditorFontSize,
  loadEditorFontSize,
  MAX_EDITOR_FONT_SIZE,
  MIN_EDITOR_FONT_SIZE,
  saveEditorFontSize,
} from "../types/editorFontSize";

const fontSize = ref(loadEditorFontSize());
const canIncreaseFontSize = computed(() => fontSize.value < MAX_EDITOR_FONT_SIZE);
const canDecreaseFontSize = computed(() => fontSize.value > MIN_EDITOR_FONT_SIZE);

export function useEditorFontSize() {
  function setFontSize(size: number) {
    const next = clampEditorFontSize(size);
    fontSize.value = next;
    saveEditorFontSize(next);
  }

  function increaseFontSize() {
    if (!canIncreaseFontSize.value) {
      return;
    }

    setFontSize(fontSize.value + 1);
  }

  function decreaseFontSize() {
    if (!canDecreaseFontSize.value) {
      return;
    }

    setFontSize(fontSize.value - 1);
  }

  return {
    fontSize: readonly(fontSize),
    canIncreaseFontSize,
    canDecreaseFontSize,
    setFontSize,
    increaseFontSize,
    decreaseFontSize,
  };
}
