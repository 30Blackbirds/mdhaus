<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { Annotation, Compartment, EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";
import { openSearchPanel, search, searchKeymap } from "@codemirror/search";
import { useEditorFontSize } from "../composables/useEditorFontSize";
import { createEditorTheme } from "../lib/editorTheme";
import type { LineRange } from "../lib/aiReference";
import { syntaxSuggestions, type SuggestionData } from "../lib/syntaxSuggestions";
import { getScrollRatio, setScrollRatio } from "../lib/scrollSync";

const { fontSize } = useEditorFontSize();
const themeCompartment = new Compartment();
const editabilityCompartment = new Compartment();
const spellcheckCompartment = new Compartment();
const suggestionCompartment = new Compartment();
/** Marks text that came in through `modelValue`, so it is not sent back as a user edit. */
const externalUpdate = Annotation.define<boolean>();

const props = withDefaults(
  defineProps<{
    modelValue: string;
    /** Changes when another document is opened. Each document gets its own undo history. */
    documentId: number;
    readonly?: boolean;
    spellcheck?: boolean;
    /** What the list at the caret can suggest. Null turns it off. */
    suggestions?: SuggestionData | null;
  }>(),
  {
    spellcheck: true,
    suggestions: null,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
  scroll: [ratio: number];
  "image-drop": [file: File];
  /** The lines with selected text; null when nothing is selected. */
  selection: [lines: LineRange | null];
}>();

const host = ref<HTMLDivElement | null>(null);
let view: EditorView | null = null;
let ignoreNextScroll = false;
let scrollCleanup: (() => void) | undefined;

function applyScrollRatio(ratio: number) {
  if (!view) {
    return;
  }

  ignoreNextScroll = true;
  setScrollRatio(view.scrollDOM, ratio);
}

function onScrollerScroll() {
  if (!view || ignoreNextScroll) {
    ignoreNextScroll = false;
    return;
  }

  emit("scroll", getScrollRatio(view.scrollDOM));
}

function insertTextAtCursor(text: string) {
  if (!view || props.readonly) {
    return;
  }

  const selection = view.state.selection.main;
  view.dispatch({
    changes: { from: selection.from, to: selection.to, insert: text },
    selection: { anchor: selection.from + text.length },
  });
  view.focus();
}

function onDragOver(event: DragEvent) {
  if (props.readonly) {
    return;
  }

  event.preventDefault();
}

function onDrop(event: DragEvent) {
  if (props.readonly) {
    return;
  }

  event.preventDefault();
  const file = event.dataTransfer?.files?.[0];
  if (!file || !file.type.startsWith("image/")) {
    return;
  }

  emit("image-drop", file);
}

defineExpose({
  setScrollRatio: applyScrollRatio,
  insertTextAtCursor,
  openSearch() {
    if (!view || props.readonly) {
      return;
    }

    openSearchPanel(view);
  },
  scrollToLine(lineNumber: number) {
    if (!view) {
      return;
    }

    const doc = view.state.doc;
    const clamped = Math.min(Math.max(1, lineNumber), doc.lines);
    const line = doc.line(clamped);

    ignoreNextScroll = true;
    view.dispatch({
      effects: EditorView.scrollIntoView(line.from, { y: "start", yMargin: 24 }),
      selection: { anchor: line.from },
    });
    view.focus();
  },
});

function selectedLines(state: EditorState): LineRange | null {
  const { main } = state.selection;
  if (main.empty) {
    return null;
  }
  // Selecting a whole line ends at the start of the next one, which is not part of it.
  return { from: state.doc.lineAt(main.from).number, to: state.doc.lineAt(main.to - 1).number };
}

function suggestionExtension() {
  return props.suggestions
    ? [
        syntaxSuggestions(() => props.suggestions!),
        EditorView.editorAttributes.of({
          style: `--suggestion-help: ${JSON.stringify(props.suggestions.t("suggestions.help"))}`,
        }),
      ]
    : [];
}

function createState(doc: string) {
  return EditorState.create({
    doc,
    extensions: [
      lineNumbers(),
      history(),
      markdown({ base: markdownLanguage, codeLanguages: languages }),
      search({ top: true }),
      suggestionCompartment.of(suggestionExtension()),
      keymap.of([...searchKeymap, ...defaultKeymap, ...historyKeymap]),
      EditorView.lineWrapping,
      editabilityCompartment.of([
        EditorState.readOnly.of(!!props.readonly),
        EditorView.editable.of(!props.readonly),
      ]),
      spellcheckCompartment.of(
        EditorView.contentAttributes.of({
          spellcheck: props.spellcheck ? "true" : "false",
        }),
      ),
      themeCompartment.of(createEditorTheme(fontSize.value)),
      EditorView.updateListener.of((update) => {
        const isExternal = update.transactions.some((tr) => tr.annotation(externalUpdate));
        if (update.docChanged && !isExternal) {
          emit("update:modelValue", update.state.doc.toString());
        }
        if (update.docChanged || update.selectionSet) {
          emit("selection", selectedLines(update.state));
        }
      }),
    ],
  });
}

onMounted(() => {
  if (!host.value) {
    return;
  }

  view = new EditorView({
    parent: host.value,
    state: createState(props.modelValue),
  });

  const scroller = view.scrollDOM;
  scroller.addEventListener("scroll", onScrollerScroll, { passive: true });
  scrollCleanup = () => scroller.removeEventListener("scroll", onScrollerScroll);
});

watch(
  () => [props.documentId, props.modelValue] as const,
  ([id, value], [previousId]) => {
    if (!view) {
      return;
    }

    if (id !== previousId) {
      // A new state, not an edit: undo must never bring back the previous document's text.
      view.setState(createState(value));
      emit("selection", null);
      return;
    }

    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
        annotations: externalUpdate.of(true),
      });
    }
  },
);

watch(
  () => [props.suggestions !== null, props.suggestions?.t("suggestions.help")],
  () => view?.dispatch({ effects: suggestionCompartment.reconfigure(suggestionExtension()) }),
);

watch(fontSize, (size) => {
  if (!view) {
    return;
  }

  view.dispatch({
    effects: themeCompartment.reconfigure(createEditorTheme(size)),
  });
});

watch(
  () => props.readonly,
  (readonly) => {
    if (!view) {
      return;
    }

    view.dispatch({
      effects: editabilityCompartment.reconfigure([
        EditorState.readOnly.of(!!readonly),
        EditorView.editable.of(!readonly),
      ]),
    });
  },
);

watch(
  () => props.spellcheck,
  (enabled) => {
    if (!view) {
      return;
    }

    view.dispatch({
      effects: spellcheckCompartment.reconfigure(
        EditorView.contentAttributes.of({
          spellcheck: enabled ? "true" : "false",
        }),
      ),
    });
  },
);

onBeforeUnmount(() => {
  scrollCleanup?.();
  scrollCleanup = undefined;
  view?.destroy();
  view = null;
});
</script>

<template>
  <div
    ref="host"
    class="markdown-editor"
    @dragover="onDragOver"
    @drop="onDrop"
  />
</template>

<style scoped lang="scss">
.markdown-editor {
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--color-background);
  color: var(--color-text);
}

.markdown-editor :deep(.cm-editor) {
  height: 100%;
}
</style>
