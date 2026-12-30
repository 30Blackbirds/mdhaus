import { computed, ref, watch, type Ref } from "vue";
import { loadReadFiles, modifiedTimes, saveReadFiles, unreadFiles, type ReadFiles } from "../lib/readFiles";
import type { FileTreeNode } from "../types/files";

/**
 * Files that something other than mdHaus has changed or made since they were last open here: another
 * app, an AI, or a pull. The first time a folder is opened, everything in it counts as read.
 */
export function useUnreadFiles(
  workspaceRoot: Readonly<Ref<string | null>>,
  fileTree: Readonly<Ref<FileTreeNode[]>>,
  filePath: Readonly<Ref<string | null>>,
) {
  const files = ref<ReadFiles>({ since: Date.now(), read: {} });
  /** Changes heard of since the tree was read. */
  const changedNow = ref<Record<string, number>>({});

  const modified = computed(() => {
    const times = modifiedTimes(fileTree.value);
    for (const [path, time] of Object.entries(changedNow.value)) {
      if (path in times) {
        times[path] = Math.max(times[path]!, time);
      }
    }
    return times;
  });
  const unread = computed(
    () => new Set(unreadFiles(modified.value, files.value).filter((path) => path !== filePath.value)),
  );

  function store(next: ReadFiles) {
    files.value = next;
    if (workspaceRoot.value) {
      saveReadFiles(workspaceRoot.value, next);
    }
  }

  /** A clock on another machine can be ahead, so the time of the file counts too. */
  const readNow = (path: string) => Math.max(Date.now(), modified.value[path] ?? 0);

  function markRead(path: string) {
    store({ ...files.value, read: { ...files.value.read, [path]: readNow(path) } });
  }

  function markAllRead() {
    const ahead = Object.keys(modified.value).filter((path) => modified.value[path]! > Date.now());
    store({ since: Date.now(), read: Object.fromEntries(ahead.map((path) => [path, readNow(path)])) });
  }

  function changedOnDisk(path: string) {
    changedNow.value = { ...changedNow.value, [path]: Date.now() };
  }

  /** A moved file keeps its time on disk, so what was read must move along. */
  function moveRead(from: string, to: string) {
    const { [from]: time, ...read } = files.value.read;
    if (time !== undefined) {
      store({ ...files.value, read: { ...read, [to]: time } });
    }
  }

  watch(
    workspaceRoot,
    (root) => {
      changedNow.value = {};
      if (root) {
        store(loadReadFiles(root) ?? { since: Date.now(), read: {} });
      }
    },
    { flush: "sync" },
  );

  // The one that is left was open until now, so what changed while it was open has been seen.
  watch(filePath, (path, previous) => [previous, path].forEach((file) => file && markRead(file)), { flush: "sync" });

  return { unread, markRead, markAllRead, changedOnDisk, moveRead };
}
