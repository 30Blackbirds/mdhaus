/** Where the text of a file is: only in the editor, on disk, or in a commit too. */
export type SaveState = "unsaved" | "saved" | "uncommitted" | "committed";

/**
 * `changedInGit` is what Git says about the file, or null when Git cannot say:
 * the folder has no repository, or reading it failed.
 */
export function saveStateOf(dirty: boolean, changedInGit: boolean | null): SaveState {
  if (dirty) {
    return "unsaved";
  }
  if (changedInGit === null) {
    return "saved";
  }
  return changedInGit ? "uncommitted" : "committed";
}
