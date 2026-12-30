import { onMounted, onUnmounted } from "vue";
import { isApplePlatform } from "@grundtone/vue";
import { findCommandForEvent } from "../commands/shortcuts";
import type { Command } from "../commands/types";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

/** The list at the caret in the editor closes with Escape before anything else does. */
function closesSuggestions(event: KeyboardEvent): boolean {
  return (
    event.key === "Escape" &&
    event.target instanceof Element &&
    Boolean(event.target.closest(".cm-editor")?.querySelector(".cm-tooltip-autocomplete"))
  );
}

/** Runs the command whose shortcut is pressed. `run` returns false to let the key through. */
export function useKeyboardShortcuts(
  commands: readonly Command[],
  run: (command: Command) => boolean,
) {
  const apple = isApplePlatform();

  function onKeyDown(event: KeyboardEvent) {
    if (closesSuggestions(event)) {
      return;
    }

    const typing = isTypingTarget(event.target);
    const command = findCommandForEvent(commands, event, { apple, typing });
    if (command && run(command)) {
      event.preventDefault();
    }
  }

  // Capture phase, so shortcuts also win over CodeMirror's own key bindings.
  onMounted(() => window.addEventListener("keydown", onKeyDown, true));
  onUnmounted(() => window.removeEventListener("keydown", onKeyDown, true));
}
