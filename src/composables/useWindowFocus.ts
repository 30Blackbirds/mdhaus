import { onMounted, onUnmounted } from "vue";

/** Runs now, and again when the user comes back to the window, for example from the browser. */
export function useWindowFocus(refresh: () => unknown) {
  const run = () => void refresh();
  onMounted(() => {
    run();
    window.addEventListener("focus", run);
  });
  onUnmounted(() => window.removeEventListener("focus", run));
}
