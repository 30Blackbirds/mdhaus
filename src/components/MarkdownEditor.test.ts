import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref, type App } from "vue";
import { EditorView } from "@codemirror/view";
import MarkdownEditor from "./MarkdownEditor.vue";

let app: App | undefined;

afterEach(() => {
  app?.unmount();
  document.body.innerHTML = "";
});

function mountEditor(initial: string) {
  const source = ref(initial);
  const onUpdate = vi.fn((value: string) => {
    source.value = value;
  });
  const host = document.createElement("div");
  document.body.append(host);

  app = createApp({
    render: () => h(MarkdownEditor, { modelValue: source.value, "onUpdate:modelValue": onUpdate }),
  });
  app.mount(host);

  const view = EditorView.findFromDOM(host.querySelector<HTMLElement>(".cm-editor")!)!;
  return { source, onUpdate, view };
}

describe("MarkdownEditor", () => {
  it("shows a newly opened document without reporting it as an edit", async () => {
    const { source, onUpdate, view } = mountEditor("# Setlist");

    source.value = "# Encore";
    await nextTick();

    expect(view.state.doc.toString()).toBe("# Encore");
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("does not report a document with Windows line endings as an edit", async () => {
    const { source, onUpdate } = mountEditor("");

    source.value = "# Encore\r\n\r\nOne more song\r\n";
    await nextTick();

    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("reports what the user types, also after another document was opened", async () => {
    const { source, onUpdate, view } = mountEditor("# Setlist");
    source.value = "# Encore";
    await nextTick();

    view.dispatch({ changes: { from: view.state.doc.length, insert: "!" }, userEvent: "input.type" });

    expect(onUpdate).toHaveBeenCalledExactlyOnceWith("# Encore!");
  });
});
