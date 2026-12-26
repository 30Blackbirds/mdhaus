import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { documentDir, homeDir } from "@tauri-apps/api/path";
import { open } from "@tauri-apps/plugin-dialog";
import { useI18n } from "../i18n/useI18n";
import { docsFiles, type DocsTemplateId } from "../lib/docsTemplates";
import { repositoryName } from "../lib/repositoryName";

/** The folder new repositories are put in, when it is not Documents. */
export const REPOSITORY_PARENT_STORAGE_KEY = "open-mdhaus-repository-parent";

export interface NewRepository {
  folder: string;
  /** Path of the page to open first. */
  frontPage: string;
  /** Set when everything is ready on this Mac, but was not sent to GitHub. */
  pushError: string | null;
}

interface Account {
  login: string;
  kind: "User" | "Organization";
}

type CreateResult =
  | { status: "created"; repository: string }
  | { status: "nameTaken" | "noAccess" | "folderTaken" };

export type NewRepositoryStep = "form" | "creating" | "filling" | "sending";
type Problem = "nameTaken" | "noAccess" | "folderTaken" | "failed";

/** Creating a docs repository: on GitHub first, then as a folder on this Mac, then sent. */
export function useNewDocsRepository(
  login: string,
  on: { created: (repository: NewRepository) => void; signedOut: () => void },
) {
  const { t, locale } = useI18n();

  const owner = ref(login);
  const name = ref("docs");
  const visibility = ref<"private" | "public">("private");
  const template = ref<DocsTemplateId>("simple");
  const parent = ref(localStorage.getItem(REPOSITORY_PARENT_STORAGE_KEY) ?? "");
  const home = ref("");

  /** Null until GitHub has answered. */
  const accounts = ref<Account[] | null>(null);
  const step = ref<NewRepositoryStep>("form");
  const problem = ref<Problem | null>(null);
  const error = ref("");
  /** On GitHub already, but the folder failed: try again from there. */
  let made: { key: string; repository: string } | null = null;

  const slug = computed(() => repositoryName(name.value));
  const folder = computed(() => `${parent.value}/${slug.value}`);
  const shownFolder = computed(() =>
    home.value && folder.value.startsWith(`${home.value}/`)
      ? `~${folder.value.slice(home.value.length)}`
      : folder.value,
  );
  const files = computed(() => docsFiles(template.value, name.value.trim(), locale.value));
  const owners = computed(() => [
    login,
    ...(accounts.value ?? []).map((account) => account.login).filter((other) => other !== login),
  ]);
  const needsAccess = computed(
    () =>
      problem.value === "noAccess" ||
      (accounts.value !== null && !accounts.value.some((account) => account.login === owner.value)),
  );
  const ready = computed(
    () => step.value === "form" && Boolean(slug.value && parent.value) && !needsAccess.value,
  );

  // What was wrong was about the old values.
  watch([owner, slug, parent], () => {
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
        on.signedOut();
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

  async function chooseParent() {
    const selected = await open({ directory: true, multiple: false, defaultPath: parent.value });
    if (typeof selected === "string") {
      parent.value = selected;
      localStorage.setItem(REPOSITORY_PARENT_STORAGE_KEY, selected);
    }
  }

  async function createOnGithub(key: string): Promise<string | null> {
    if (made?.key === key) {
      return made.repository;
    }
    const kind = accounts.value?.find((account) => account.login === owner.value)?.kind;
    const result = await invoke<CreateResult>("github_create_repository", {
      organization: kind === "Organization" ? owner.value : null,
      name: slug.value,
      private: visibility.value === "private",
      folder: folder.value,
    });
    if (result.status !== "created") {
      problem.value = result.status;
      step.value = "form";
      return null;
    }
    made = { key, repository: result.repository };
    return result.repository;
  }

  async function create() {
    if (!ready.value) {
      return;
    }
    problem.value = null;
    // The form is hidden from here on, so none of this changes on the way.
    const target = folder.value;
    try {
      step.value = "creating";
      const repository = await createOnGithub(`${owner.value}/${slug.value}`);
      if (!repository) {
        return;
      }
      step.value = "filling";
      await invoke("github_start_repository", {
        repository,
        folder: target,
        files: files.value,
        message: t("github.new.commitMessage"),
      });
    } catch (reason) {
      fail(reason);
      return;
    }

    step.value = "sending";
    const pushError = await invoke("git_push_workspace", { workspacePath: target }).then(
      () => null,
      (reason) => String(reason),
    );
    on.created({ folder: target, frontPage: `${target}/${files.value[0]!.path}`, pushError });
  }

  // Access is given in the browser, so look again when the user comes back.
  const refresh = () => void loadAccounts();
  onMounted(async () => {
    window.addEventListener("focus", refresh);
    refresh();
    home.value = await homeDir();
    parent.value ||= await documentDir();
  });
  onUnmounted(() => window.removeEventListener("focus", refresh));

  return {
    owner,
    owners,
    name,
    slug,
    visibility,
    template,
    files,
    shownFolder,
    chooseParent,
    needsAccess,
    step,
    problem,
    error,
    ready,
    create,
  };
}
