import { computed, ref, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { basename } from "../lib/paths";
import { useRepositoryParent } from "./useRepositoryParent";
import { useWindowFocus } from "./useWindowFocus";

export interface GithubRepository {
  /** `owner/name` */
  name: string;
  private: boolean;
  pushedAt: string | null;
  /** Where it is, when it is on this Mac already. */
  folder: string | null;
}

/** A repository that is ready to be opened, and if it was just fetched. */
export interface OpenedRepository {
  folder: string;
  isNew: boolean;
}

/** Find a repository on GitHub and get it, unless it is on this Mac already. */
export function useOpenFromGithub(
  recentFolders: string[],
  on: { opened: (repository: OpenedRepository) => void; signedOut: () => void },
) {
  const { parent, load, choose, short } = useRepositoryParent();

  /** Null until GitHub has answered. */
  const repositories = ref<GithubRepository[] | null>(null);
  const query = ref("");
  const picked = ref("");
  const cloning = ref(false);
  const folderTaken = ref(false);
  const error = ref<{ about: "list" | "clone"; text: string } | null>(null);

  const found = computed(() => {
    const wanted = query.value.trim().toLowerCase();
    return (repositories.value ?? []).filter(({ name }) => name.toLowerCase().includes(wanted));
  });
  /** Only what can be seen in the list. */
  const choice = computed(() => found.value.find(({ name }) => name === picked.value));
  const folder = computed(() =>
    choice.value ? `${parent.value}/${basename(choice.value.name)}` : "",
  );
  const shownFolder = computed(() => short(folder.value));

  // What was wrong was about the last choice.
  watch([picked, folder], forget);

  function forget() {
    folderTaken.value = false;
    if (error.value?.about === "clone") {
      error.value = null;
    }
  }

  async function refresh() {
    if (cloning.value) {
      return;
    }
    try {
      if (!parent.value) {
        await load();
      }
      const answer = await invoke<GithubRepository[] | null>("github_repositories", {
        folders: recentFolders,
        parent: parent.value,
      });
      if (!answer) {
        on.signedOut();
        return;
      }
      repositories.value = answer;
      if (error.value?.about === "list") {
        error.value = null;
      }
    } catch (reason) {
      error.value = { about: "list", text: String(reason) };
    }
  }

  async function chooseParent() {
    await choose();
    await refresh();
  }

  async function open() {
    if (!choice.value || cloning.value) {
      return;
    }
    if (choice.value.folder) {
      on.opened({ folder: choice.value.folder, isNew: false });
      return;
    }
    const target = folder.value;
    forget();
    cloning.value = true;
    try {
      const isCloned = await invoke<boolean>("github_clone_repository", {
        repository: choice.value.name,
        folder: target,
      });
      if (isCloned) {
        on.opened({ folder: target, isNew: true });
      } else {
        folderTaken.value = true;
      }
    } catch (reason) {
      error.value = { about: "clone", text: String(reason) };
    } finally {
      cloning.value = false;
    }
  }

  useWindowFocus(refresh);

  return {
    repositories,
    found,
    query,
    picked,
    choice,
    shownFolder,
    chooseParent,
    folderTaken,
    cloning,
    error,
    open,
  };
}
