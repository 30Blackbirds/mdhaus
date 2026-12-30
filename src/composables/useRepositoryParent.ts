import { ref } from "vue";
import { documentDir, homeDir } from "@tauri-apps/api/path";
import { open } from "@tauri-apps/plugin-dialog";

export const REPOSITORY_PARENT_STORAGE_KEY = "open-mdhaus-repository-parent";

/** The folder that repositories from GitHub are put in. The last choice is remembered. */
export function useRepositoryParent() {
  const parent = ref(localStorage.getItem(REPOSITORY_PARENT_STORAGE_KEY) ?? "");
  const home = ref("");

  /** Known once this is done: the folders come from the system. */
  async function load() {
    home.value = await homeDir();
    parent.value ||= await documentDir();
  }

  async function choose() {
    const selected = await open({ directory: true, multiple: false, defaultPath: parent.value });
    if (typeof selected === "string") {
      parent.value = selected;
      localStorage.setItem(REPOSITORY_PARENT_STORAGE_KEY, selected);
    }
  }

  /** With ~ for the home folder. */
  function short(path: string) {
    return home.value && path.startsWith(`${home.value}/`)
      ? `~${path.slice(home.value.length)}`
      : path;
  }

  return { parent, load, choose, short };
}
