import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref, type App } from "vue";
import { undo } from "@codemirror/commands";
import { EditorView } from "@codemirror/view";
import MarkdownEditor from "./MarkdownEditor.vue";

let app: App | undefined;

afterEach(() => {
  app?.unmount();
  document.body.innerHTML = "";
});

function mountEditor(initial: string) {
  const source = ref(initial);
  const documentId = ref(0);
  const onUpdate = vi.fn((value: string) => {
    source.value = value;
  });
  const host = document.createElement("div");
  document.body.append(host);

  app = createApp({
    render: () =>
      h(MarkdownEditor, {
        modelValue: source.value,
        documentId: documentId.value,
        "onUpdate:modelValue": onUpdate,
      }),
  });
  app.mount(host);

  const view = EditorView.findFromDOM(host.querySelector<HTMLElement>(".cm-editor")!)!;

  async function openDocument(text: string) {
    source.value = text;
    documentId.value += 1;
    await nextTick();
  }

  async function replaceText(text: string) {
    source.value = text;
    await nextTick();
  }

  function type(text: string) {
    view.dispatch({ changes: { from: view.state.doc.length, insert: text }, userEvent: "input.type" });
  }

  return { source, onUpdate, view, openDocument, replaceText, type };
}

describe("MarkdownEditor", () => {
  it("shows a newly opened document without reporting it as an edit", async () => {
    const { onUpdate, view, openDocument } = mountEditor("# Setlist");

    await openDocument("# Encore");

    expect(view.state.doc.toString()).toBe("# Encore");
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("does not report a document with Windows line endings as an edit", async () => {
    const { onUpdate, openDocument } = mountEditor("");

    await openDocument("# Encore\r\n\r\nOne more song\r\n");

    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("does not report text the app replaced in the open document as an edit", async () => {
    const { onUpdate, view, replaceText } = mountEditor("# Setlist");

    await replaceText("# Setlist, changed on disk");

    expect(view.state.doc.toString()).toBe("# Setlist, changed on disk");
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("reports what the user types, also after another document was opened", async () => {
    const { onUpdate, openDocument, type } = mountEditor("# Setlist");
    await openDocument("# Encore");

    type("!");

    expect(onUpdate).toHaveBeenCalledExactlyOnceWith("# Encore!");
  });

  it("has nothing to undo right after a document was opened", async () => {
    const { source, view, openDocument, type } = mountEditor("# Setlist");
    type("!");
    await openDocument("# Encore");

    expect(undo(view)).toBe(false);
    expect(source.value).toBe("# Encore");
  });

  it("undoes edits only back to the text the document was opened with", async () => {
    const { source, view, openDocument, type } = mountEditor("# Setlist");
    await openDocument("# Encore");
    type("!");

    undo(view);
    undo(view);

    expect(source.value).toBe("# Encore");
  });

  it("starts a new history even when both documents have the same text", async () => {
    const { source, view, openDocument, type } = mountEditor("");
    type("lyrics");
    view.dispatch({ changes: { from: 0, to: view.state.doc.length }, userEvent: "delete" });
    await nextTick();
    await openDocument("");

    expect(undo(view)).toBe(false);
    expect(source.value).toBe("");
  });

  it("can undo text the app replaced in the open document", async () => {
    const { source, view, replaceText } = mountEditor("# Setlist");
    await replaceText("---\ntitle: Setlist\n---\n# Setlist");

    undo(view);

    expect(source.value).toBe("# Setlist");
  });
});
