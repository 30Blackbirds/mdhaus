import { computed, reactive, ref, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { repositoryName } from "../lib/repositoryName";
import { useWindowFocus } from "./useWindowFocus";

interface Account {
  login: string;
  kind: "User" | "Organization";
}

type CreateResult =
  | { status: "created"; repository: string }
  | { status: "nameTaken" | "noAccess" | "folderTaken" };

export const NEW_REPOSITORY_STEPS = ["creating", "filling", "sending"] as const;
type Problem = "nameTaken" | "noAccess" | "folderTaken" | "failed";

interface Target {
  folder: string;
  /** The folder is made on the way, so nothing may be there yet. */
  isNewFolder: boolean;
  /** Make the folder ready to be sent to `owner/name`. */
  fill: (repository: string) => Promise<unknown>;
}

/** Everything is ready on this Mac. `pushError` is set when it was not sent to GitHub. */
export interface SentRepository {
  pushError: string | null;
}

/** A new repository: on GitHub first, then the folder on this Mac is made ready, then sent. */
export function useNewRepository(login: string, suggestedName: string, signedOut: () => void) {
  const owner = ref(login);
  const name = ref(suggestedName);
  const visibility = ref<"private" | "public">("private");

  /** Null until GitHub has answered. */
  const accounts = ref<Account[] | null>(null);
  const step = ref<"form" | (typeof NEW_REPOSITORY_STEPS)[number]>("form");
  const problem = ref<Problem | null>(null);
  const error = ref("");
  /** On GitHub already, but the folder failed: try again from there. */
  let made: { key: string; repository: string } | null = null;

  const slug = computed(() => repositoryName(name.value));
  const owners = computed(() => [
    login,
    ...(accounts.value ?? []).map((account) => account.login).filter((other) => other !== login),
  ]);
  const needsAccess = computed(
    () =>
      problem.value === "noAccess" ||
      (accounts.value !== null && !accounts.value.some((account) => account.login === owner.value)),
  );
  const ready = computed(() => step.value === "form" && Boolean(slug.value) && !needsAccess.value);

  // What was wrong was about the old values.
  watch([owner, slug], () => {
    problem.value = null;
  });

  function fail(reason: unknown) {
    problem.value = "failed";
    error.value = String(reason);
    step.value = "form";
  }

  async function loadAccounts() {
    if (step.value !== "form") {
      return;
    }
    try {
      const answer = await invoke<Account[] | null>("github_accounts");
      if (!answer) {
        signedOut();
        return;
      }
      // The first time an account has let mdHaus in, begin with one that has.
      const isFirst = !accounts.value?.length;
      accounts.value = answer;
      if (isFirst && answer[0] && !answer.some((account) => account.login === owner.value)) {
        owner.value = answer[0].login;
      }
      if (problem.value === "noAccess") {
        problem.value = null;
      }
    } catch (reason) {
      if (step.value === "form") {
        fail(reason);
      }
    }
  }

  async function createOnGithub(newFolder: string | null): Promise<string | null> {
    const key = `${owner.value}/${slug.value}`;
    if (made?.key === key) {
      return made.repository;
    }
    const kind = accounts.value?.find((account) => account.login === owner.value)?.kind;
    const result = await invoke<CreateResult>("github_create_repository", {
      organization: kind === "Organization" ? owner.value : null,
      name: slug.value,
      private: visibility.value === "private",
      newFolder,
    });
    if (result.status !== "created") {
      problem.value = result.status;
      step.value = "form";
      return null;
    }
    made = { key, repository: result.repository };
    return result.repository;
  }

  /** Null when it stopped on the way. The form then tells why. */
  async function send({ folder, isNewFolder, fill }: Target): Promise<SentRepository | null> {
    if (!ready.value) {
      return null;
    }
    problem.value = null;
    try {
      // The form is hidden from here on, so none of it changes on the way.
      step.value = "creating";
      const repository = await createOnGithub(isNewFolder ? folder : null);
      if (!repository) {
        return null;
      }
      step.value = "filling";
      await fill(repository);
    } catch (reason) {
      fail(reason);
      return null;
    }

    step.value = "sending";
    const pushError = await invoke("git_push_workspace", { workspacePath: folder }).then(
      () => null,
      (reason) => String(reason),
    );
    return { pushError };
  }

  // Access is given in the browser, so look again when the user comes back.
  useWindowFocus(loadAccounts);

  return reactive({
    login,
    owner,
    owners,
    name,
    slug,
    visibility,
    needsAccess,
    step,
    problem,
    error,
    ready,
    send,
  });
}

export type NewRepositoryForm = ReturnType<typeof useNewRepository>;
