import { onMounted, onUnmounted, ref } from "vue";
import { invoke } from "@tauri-apps/api/core";

export type GithubLoginStep = "loading" | "code" | "waiting" | "expired" | "denied" | "failed";

type LoginResult =
  | { status: "connected"; login: string }
  | { status: "expired" | "denied" | "cancelled" };

/** Signing in with a code, from the dialog opens until it closes. */
export function useGithubLogin(onConnected: (login: string) => void) {
  const step = ref<GithubLoginStep>("loading");
  const code = ref("");
  const error = ref("");
  let open = true;

  const cancel = () => void invoke("github_cancel_login");

  async function start() {
    step.value = "loading";
    try {
      code.value = await invoke<string>("github_start_login");
      if (!open) {
        cancel(); // Closed before the code came.
        return;
      }
      step.value = "code";
      // Wait from now on: the user may also open GitHub without the button.
      const result = await invoke<LoginResult>("github_wait_for_login");
      if (!open || result.status === "cancelled") {
        return;
      }
      if (result.status === "connected") {
        onConnected(result.login);
      } else {
        step.value = result.status;
      }
    } catch (reason) {
      error.value = String(reason);
      step.value = "failed";
    }
  }

  onMounted(start);
  onUnmounted(() => {
    open = false;
    cancel();
  });

  return { step, code, error, start };
}
