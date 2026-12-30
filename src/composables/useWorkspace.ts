import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { open, save } from "@tauri-apps/plugin-dialog";
import { useI18n } from "../i18n/useI18n";
import type { FileTreeNode, MarkdownDocument } from "../types/files";
import type {
  ExternalChange,
  WorkspaceFileChanged,
  WorkspaceTreeChanged,
} from "../types/workspace";
import type { RecentFileEntry } from "../types/recent";
import type { WorkspaceGitInfo, FileGitAuthor, GitContributor, GitCommitResult } from "../types/git";
import { loadPreferences } from "../types/preferences";
import { flattenMarkdownFiles, flattenDirectoryPaths, nextAvailablePath, nextUntitledFolderPath } from "../lib/fileTree";
import { getTemplateBaseName, getTemplateContent, type FileTemplateId } from "../lib/fileTemplates";
import {
  forgetRecentFile,
  forgetRecentFolder,
  getRecentFiles,
  getRecentFolders,
  recordRecentFile,
  recordRecentFolder,
  renameRecentFile,
} from "../lib/recentPaths";
import {
  loadFavouriteFiles,
  removeFavouriteFile,
  replaceFavouriteFilePath,
  toggleFavouriteFile,
} from "../lib/favorites";
import {
  buildHtmlDocument,
  defaultHtmlExportPath,
  ExportHtmlDocumentError,
} from "../lib/exportHtmlDocument";
import { PrintDocumentError, printMarkdownDocument } from "../lib/printDocument";
import type { RenderMarkdownOptions } from "../lib/markdown";
import { extractHeadings } from "../lib/headings";
import { findBacklinksForFile, type BacklinkEntry } from "../lib/backlinks";
import { listWorkspaceTags, type TagEntry } from "../lib/tags";
import { APP_NAME } from "../lib/brand";
import { basename, dirname, isInside } from "../lib/paths";
import { saveStateOf, type SaveState } from "../lib/saveState";
import type { NoticeAction, NoticeKind, Notify } from "./useNotice";
import { useUnreadFiles } from "./useUnreadFiles";

const MARKDOWN_EXTENSIONS = ["md", "markdown", "mdx", "txt"];

function isValidFileName(name: string): boolean {
  if (name.trim().length === 0) {
    return false;
  }

  return !name.includes("/") && !name.includes("\\");
}

function isValidRelativePath(path: string): boolean {
  if (path.trim().length === 0) {
    return false;
  }

  if (path.startsWith("/") || path.includes("\\")) {
    return false;
  }

  const segments = path.split("/");
  return segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..");
}

function defaultTocExportPath(path: string | null): string {
  if (!path) {
    return "toc.md";
  }

  const lastSlash = path.lastIndexOf("/");
  const lastDot = path.lastIndexOf(".");
  if (lastDot > lastSlash) {
    return `${path.slice(0, lastDot)}.toc.md`;
  }

  return `${path}.toc.md`;
}

function buildMarkdownToc(source: string): string {
  const headings = extractHeadings(source);
  if (headings.length === 0) {
    return "";
  }

  return headings
    .map((heading) => `${"  ".repeat(Math.max(0, heading.level - 1))}- [${heading.text}](#${heading.id})`)
    .join("\n");
}

export function useWorkspace({ notify }: { notify: Notify }) {
  const { t, locale } = useI18n();

  const content = ref("");
  const filePath = ref<string | null>(null);
  const workspaceRoot = ref<string | null>(null);
  const fileTree = shallowRef<FileTreeNode[]>([]);
  const dirty = ref(false);
  /** Changes when another document is opened, but not when the open one is saved or renamed. */
  const documentId = ref(0);
  const status = ref("");
  const { unread, markRead, markAllRead, changedOnDisk, moveRead } = useUnreadFiles(workspaceRoot, fileTree, filePath);
  const loadingPath = ref<string | null>(null);
  const externalChange = ref<ExternalChange | null>(null);

  const dirtyPathMap = ref<Record<string, boolean>>({});
  const contentCache = new Map<string, string>();
  const cacheRevision = ref(0);
  const recentFolders = ref(getRecentFolders());
  const recentFiles = ref(getRecentFiles());
  const workspaceGitInfo = ref<WorkspaceGitInfo | null>(null);
  /** The folder is only on this Mac, so it can be published. */
  const canPublishWorkspace = ref(false);
  const workspaceGitChangedPaths = ref<Record<string, boolean>>({});
  /** False when Git could not say, so that no file is called committed by mistake. */
  const workspaceGitChangesKnown = ref(false);
  const fileGitAuthor = ref<FileGitAuthor | null>(null);
  const gitContributors = ref<GitContributor[]>([]);
  const gitSyncing = ref<"push" | "pull" | null>(null);
  const workspaceTags = ref<TagEntry[]>([]);
  const tagsLoading = ref(false);
  const favouriteFiles = ref<string[]>(loadFavouriteFiles());
  const openTabs = ref<string[]>([]);
  const diskContentByPath = ref<Record<string, string>>({});
  const backlinks = ref<BacklinkEntry[]>([]);
  const backlinksLoading = ref(false);

  /** The outcome of an action: shown as a notice and kept in the status bar. */
  function report(kind: NoticeKind, message: string, action?: NoticeAction) {
    status.value = message;
    notify(kind, message, action);
  }

  function addToOpenTabs(path: string) {
    if (!openTabs.value.includes(path)) {
      openTabs.value = [...openTabs.value, path];
    }
  }

  function removeFromOpenTabs(path: string) {
    openTabs.value = openTabs.value.filter((candidate) => candidate !== path);
  }

  async function loadDiskContent(path: string): Promise<string> {
    try {
      const doc = await invoke<MarkdownDocument>("read_markdown_file", { path });
      diskContentByPath.value = { ...diskContentByPath.value, [path]: doc.content };
      return doc.content;
    } catch {
      return diskContentByPath.value[path] ?? "";
    }
  }

  /** Text of each file, with unsaved changes. Unreadable files are left out. */
  async function readSources(paths: readonly string[]): Promise<Record<string, string>> {
    const sources: Record<string, string> = {};
    for (const path of paths) {
      const cached = contentCache.get(path);
      if (cached !== undefined) {
        sources[path] = cached;
        continue;
      }

      try {
        const doc = await invoke<MarkdownDocument>("read_markdown_file", { path });
        sources[path] = doc.content;
      } catch {
        // Skip unreadable files.
      }
    }
    return sources;
  }

  async function refreshBacklinks() {
    if (!filePath.value) {
      backlinks.value = [];
      return;
    }

    const target = filePath.value;
    backlinksLoading.value = true;
    try {
      const sources = await readSources(workspaceFiles.value);
      if (filePath.value === target) {
        backlinks.value = findBacklinksForFile(target, sources, workspaceFiles.value);
      }
    } finally {
      backlinksLoading.value = false;
    }
  }

  function closeTab(path: string) {
    if (!openTabs.value.includes(path)) {
      return;
    }

    const index = openTabs.value.indexOf(path);
    removeFromOpenTabs(path);

    if (filePath.value !== path) {
      return;
    }

    const fallback = openTabs.value[Math.min(index, openTabs.value.length - 1)];
    if (fallback) {
      void openFileFromTree(fallback);
      return;
    }

    rememberCurrentFile();
    showNothing();
  }

  function touchRecentFolder(path: string) {
    recentFolders.value = recordRecentFolder(path);
  }

  function touchRecentFile(path: string) {
    let root = workspaceRoot.value;
    if (!root || !path.startsWith(`${root}/`)) {
      root = dirname(path);
    }

    if (root.length === 0) {
      return;
    }

    recentFiles.value = recordRecentFile(path, root);
  }

  function bumpCacheRevision() {
    cacheRevision.value += 1;
  }

  function getCachedContents(): Record<string, string> {
    return Object.fromEntries(contentCache);
  }

  function showDocument(path: string | null, text: string) {
    filePath.value = path;
    content.value = text;
    documentId.value += 1;
  }

  function showNothing() {
    showDocument(null, "");
    dirty.value = false;
  }

  status.value = t("status.ready");

  watch(locale, () => {
    status.value = t("status.ready");
  });

  function markDirty(path: string) {
    dirtyPathMap.value[path] = true;
  }

  /** Counts as not committed until Git has been asked again. */
  function markSaved(path: string) {
    clearDirty(path);
    markRead(path);
    if (workspaceGitChangesKnown.value) {
      workspaceGitChangedPaths.value = { ...workspaceGitChangedPaths.value, [path]: true };
    }
  }

  function clearDirty(path: string) {
    if (!dirtyPathMap.value[path]) {
      return;
    }

    const next = { ...dirtyPathMap.value };
    delete next[path];
    dirtyPathMap.value = next;
  }

  function isDirtyPath(path: string): boolean {
    return !!dirtyPathMap.value[path];
  }

  const title = computed(() => {
    if (!filePath.value) {
      return APP_NAME;
    }
    const name = basename(filePath.value);
    return `${dirty.value ? "• " : ""}${name} — ${APP_NAME}`;
  });

  /** Names of the files with changes that are not saved to disk. */
  const unsavedFiles = computed(() => Object.keys(dirtyPathMap.value).map(basename));

  const workspaceLabel = computed(() => {
    if (!workspaceRoot.value) {
      return t("files.noFolder");
    }
    return basename(workspaceRoot.value);
  });

  const workspaceFiles = computed(() => flattenMarkdownFiles(fileTree.value));

  function rememberCurrentFile() {
    if (!filePath.value) {
      return;
    }

    contentCache.set(filePath.value, content.value);
    bumpCacheRevision();
    if (dirty.value) {
      markDirty(filePath.value);
    } else {
      clearDirty(filePath.value);
    }
  }

  function setContent(value: string) {
    if (!filePath.value) {
      return;
    }

    content.value = value;
    dirty.value = true;
    contentCache.set(filePath.value, value);
    bumpCacheRevision();
    markDirty(filePath.value);
  }

  function applyDiskContent(path: string, diskContent: string) {
    contentCache.set(path, diskContent);
    diskContentByPath.value = { ...diskContentByPath.value, [path]: diskContent };
    bumpCacheRevision();

    if (filePath.value === path) {
      content.value = diskContent;
      dirty.value = false;
      clearDirty(path);
    }
  }

  async function startWorkspaceWatch(root: string) {
    try {
      await invoke("start_workspace_watch", { root });
    } catch (error) {
      report("error", t("status.watchFailed", { error: String(error) }));
    }
  }

  async function refreshWorkspaceGitInfo() {
    if (!workspaceRoot.value) {
      workspaceGitInfo.value = null;
      canPublishWorkspace.value = false;
      return;
    }

    const root = workspaceRoot.value;
    try {
      workspaceGitInfo.value = await invoke<WorkspaceGitInfo | null>("read_workspace_git_info", {
        workspacePath: workspaceRoot.value,
      });
    } catch {
      workspaceGitInfo.value = null;
    }

    const canPublish =
      !workspaceGitInfo.value &&
      (await invoke<boolean>("can_publish_folder", { folder: root }).catch(() => false));
    // Another folder may have been opened while waiting.
    if (workspaceRoot.value === root) {
      canPublishWorkspace.value = canPublish;
    }
  }

  async function refreshWorkspaceGitChangedPaths() {
    if (!workspaceRoot.value || !workspaceGitInfo.value) {
      workspaceGitChangedPaths.value = {};
      workspaceGitChangesKnown.value = false;
      return;
    }

    try {
      const changed = await invoke<string[]>("read_workspace_git_changed_paths", {
        workspacePath: workspaceRoot.value,
      });
      workspaceGitChangedPaths.value = Object.fromEntries(changed.map((path) => [path, true]));
      workspaceGitChangesKnown.value = true;
    } catch {
      workspaceGitChangedPaths.value = {};
      workspaceGitChangesKnown.value = false;
    }
  }

  function saveStateFor(path: string): SaveState {
    const known =
      workspaceGitChangesKnown.value && workspaceRoot.value !== null && isInside(path, workspaceRoot.value);
    return saveStateOf(
      dirtyPathMap.value[path] === true,
      known ? workspaceGitChangedPaths.value[path] === true : null,
    );
  }

  async function refreshFileGitAuthor() {
    if (!filePath.value || !workspaceGitInfo.value) {
      fileGitAuthor.value = null;
      return;
    }

    try {
      fileGitAuthor.value = await invoke<FileGitAuthor | null>("read_file_git_last_author", {
        filePath: filePath.value,
      });
    } catch {
      fileGitAuthor.value = null;
    }
  }

  async function refreshGitContributors() {
    if (!workspaceRoot.value || !workspaceGitInfo.value) {
      gitContributors.value = [];
      return;
    }

    try {
      gitContributors.value = await invoke<GitContributor[]>("read_workspace_git_contributors", {
        workspacePath: workspaceRoot.value,
      });
    } catch {
      gitContributors.value = [];
    }
  }

  async function refreshWorkspaceGitState() {
    await refreshWorkspaceGitInfo();
    if (!workspaceGitInfo.value) {
      workspaceGitChangedPaths.value = {};
      workspaceGitChangesKnown.value = false;
      gitContributors.value = [];
      fileGitAuthor.value = null;
      return;
    }

    await Promise.all([
      refreshWorkspaceGitChangedPaths(),
      refreshGitContributors(),
      refreshFileGitAuthor(),
    ]);
  }

  async function refreshWorkspaceTags() {
    if (!workspaceRoot.value) {
      workspaceTags.value = [];
      return;
    }

    const root = workspaceRoot.value;
    tagsLoading.value = true;
    try {
      const sources = await readSources(workspaceFiles.value);
      if (workspaceRoot.value === root) {
        workspaceTags.value = listWorkspaceTags(sources);
      }
    } finally {
      tagsLoading.value = false;
    }
  }

  async function refreshWorkspaceTree() {
    if (!workspaceRoot.value) {
      return;
    }

    try {
      const tree = await invoke<FileTreeNode[]>("list_markdown_tree", { root: workspaceRoot.value });
      fileTree.value = tree;
      await refreshWorkspaceGitState();
      void refreshWorkspaceTags();
    } catch (error) {
      report("error", t("status.treeRefreshFailed", { error: String(error) }));
    }
  }

  /** Closes what belongs to the old folder. Files with unsaved changes stay open. */
  function leaveWorkspace(nextRoot: string | null) {
    rememberCurrentFile();
    const keep = (path: string) => isDirtyPath(path) || isInside(path, nextRoot);

    openTabs.value = openTabs.value.filter(keep);
    for (const path of contentCache.keys()) {
      if (!keep(path)) {
        contentCache.delete(path);
      }
    }
    diskContentByPath.value = Object.fromEntries(
      Object.entries(diskContentByPath.value).filter(([path]) => keep(path)),
    );
    bumpCacheRevision();

    if (filePath.value && !keep(filePath.value)) {
      showNothing();
    }
  }

  async function closeFolder() {
    if (!workspaceRoot.value) {
      return;
    }

    leaveWorkspace(null);
    workspaceRoot.value = null;
    fileTree.value = [];
    workspaceTags.value = [];
    backlinks.value = [];
    await invoke("stop_workspace_watch").catch(() => undefined);
    await refreshWorkspaceGitState();
    if (openTabs.value.length > 0) {
      report("info", t("status.unsavedStayOpen"));
    } else {
      status.value = t("status.ready");
    }
  }

  async function openFolderAt(root: string) {
    status.value = t("status.scanning");
    try {
      const tree = await invoke<FileTreeNode[]>("list_markdown_tree", { root });
      if (workspaceRoot.value !== root) {
        leaveWorkspace(root);
      }
      workspaceRoot.value = root;
      fileTree.value = tree;
      await startWorkspaceWatch(root);
      touchRecentFolder(root);
      await refreshWorkspaceGitState();
      void refreshWorkspaceTags();
      status.value = t("status.openedFolder", { name: basename(root) });
    } catch (error) {
      report("error", t("status.folderScanFailed", { error: String(error) }));
    }
  }

  async function openFolder() {
    const selected = await open({
      directory: true,
      multiple: false,
    });

    if (!selected || Array.isArray(selected)) {
      return;
    }

    await openFolderAt(selected);
  }

  async function openFile() {
    const selected = await open({
      multiple: false,
      filters: [
        { name: "Markdown", extensions: MARKDOWN_EXTENSIONS },
        { name: "All Files", extensions: ["*"] },
      ],
    });

    if (!selected || Array.isArray(selected)) {
      return;
    }

    await openFileAt(selected);
  }

  /** Opens a file from anywhere on the Mac, as it is on disk now. Unsaved text is kept. */
  async function openFileAt(path: string) {
    rememberCurrentFile();
    if (isDirtyPath(path)) {
      await openFileFromTree(path);
      return;
    }
    status.value = t("status.opening");

    try {
      const doc = await invoke<MarkdownDocument>("read_markdown_file", { path });
      contentCache.set(doc.path, doc.content);
      diskContentByPath.value = { ...diskContentByPath.value, [doc.path]: doc.content };
      bumpCacheRevision();
      showDocument(doc.path, doc.content);
      dirty.value = false;
      addToOpenTabs(doc.path);
      touchRecentFile(doc.path);
      status.value = t("status.openedFile", { name: basename(doc.path) });
    } catch (error) {
      report("error", t("status.openFailed", { error: String(error) }));
    }
  }

  async function openAdjacentFile(direction: 1 | -1) {
    const files = workspaceFiles.value;
    if (files.length === 0) {
      report("info", t("status.noFilesInWorkspace"));
      return;
    }

    const currentIndex = filePath.value ? files.indexOf(filePath.value) : -1;
    const nextIndex =
      currentIndex === -1
        ? direction === 1
          ? 0
          : files.length - 1
        : (currentIndex + direction + files.length) % files.length;

    await openFileFromTree(files[nextIndex]);
  }

  async function openNextFile() {
    await openAdjacentFile(1);
  }

  async function openPreviousFile() {
    await openAdjacentFile(-1);
  }

  async function openFileFromTree(path: string): Promise<boolean> {
    if (filePath.value === path) {
      return true;
    }

    rememberCurrentFile();
    loadingPath.value = path;

    try {
      if (contentCache.has(path)) {
        showDocument(path, contentCache.get(path) ?? "");
        dirty.value = isDirtyPath(path);
        addToOpenTabs(path);
        touchRecentFile(path);
        void loadDiskContent(path);
        void refreshBacklinks();
        status.value = t("status.openedFile", { name: basename(path) });
        return true;
      }

      status.value = t("status.opening");
      const doc = await invoke<MarkdownDocument>("read_markdown_file", { path });
      contentCache.set(path, doc.content);
      diskContentByPath.value = { ...diskContentByPath.value, [path]: doc.content };
      bumpCacheRevision();
      showDocument(path, doc.content);
      dirty.value = false;
      addToOpenTabs(path);
      touchRecentFile(doc.path);
      void refreshBacklinks();
      status.value = t("status.openedFile", { name: basename(doc.path) });
      return true;
    } catch (error) {
      report("error", t("status.openFailed", { error: String(error) }));
      return false;
    } finally {
      loadingPath.value = null;
    }
  }

  async function openRecentFolder(path: string) {
    rememberCurrentFile();
    await openFolderAt(path);
    if (workspaceRoot.value !== path) {
      recentFolders.value = forgetRecentFolder(path);
    }
  }

  async function openRecentFile(entry: RecentFileEntry) {
    rememberCurrentFile();

    if (workspaceRoot.value !== entry.workspaceRoot) {
      await openFolderAt(entry.workspaceRoot);
      if (workspaceRoot.value !== entry.workspaceRoot) {
        return;
      }
    }

    const opened = await openFileFromTree(entry.path);
    if (!opened) {
      recentFiles.value = forgetRecentFile(entry.path);
    }
  }

  function getCreateFolderParent(): string {
    if (!workspaceRoot.value) {
      return "";
    }

    if (filePath.value) {
      const parent = dirname(filePath.value);
      if (parent === workspaceRoot.value || parent.startsWith(`${workspaceRoot.value}/`)) {
        return parent;
      }
    }

    return workspaceRoot.value;
  }

  function suggestNewFolderName(): string {
    if (!workspaceRoot.value) {
      return "untitled-folder";
    }

    const parent = getCreateFolderParent();
    const path = nextUntitledFolderPath(parent, flattenDirectoryPaths(fileTree.value));
    return basename(path);
  }

  async function createNewFile(templateId: FileTemplateId = "blank") {
    if (!workspaceRoot.value) {
      report("info", t("status.chooseFolderFirst"));
      return;
    }

    rememberCurrentFile();

    const baseName = getTemplateBaseName(templateId);
    const path = nextAvailablePath(workspaceRoot.value, workspaceFiles.value, baseName);
    const initialContent = getTemplateContent(templateId, locale.value ?? "en");

    status.value = t("status.creatingFile");
    try {
      const saved = await invoke<MarkdownDocument>("write_markdown_file", {
        path,
        content: initialContent,
        backup: false,
      });
      await invoke("notify_file_saved", { path: saved.path });
      await refreshWorkspaceTree();
      contentCache.set(saved.path, saved.content);
      bumpCacheRevision();
      showDocument(saved.path, saved.content);
      dirty.value = false;
      diskContentByPath.value = { ...diskContentByPath.value, [saved.path]: saved.content };
      addToOpenTabs(saved.path);
      touchRecentFile(saved.path);
      report("success", t("status.createdFile", { name: basename(saved.path) }));
    } catch (error) {
      report("error", t("status.createFileFailed", { error: String(error) }));
    }
  }

  async function createNewFolder(folderName: string): Promise<boolean> {
    if (!workspaceRoot.value) {
      report("info", t("status.chooseFolderFirst"));
      return false;
    }

    const trimmed = folderName.trim();
    if (!isValidFileName(trimmed)) {
      report("error", t("status.invalidFileName"));
      return false;
    }

    const parent = getCreateFolderParent();
    const target = `${parent}/${trimmed}`;

    status.value = t("status.creatingFolder");
    try {
      await invoke<string>("create_markdown_folder", { path: target });
      await refreshWorkspaceTree();
      report("success", t("status.createdFolder", { name: trimmed }));
      return true;
    } catch (error) {
      const message = String(error);
      report(
        "error",
        message.includes("Destination already exists")
          ? t("status.folderExists")
          : t("status.createFolderFailed", { error: message }),
      );
      return false;
    }
  }

  function reportFailedBackup({ path, backupError }: MarkdownDocument) {
    if (backupError) {
      report("error", t("status.backupFailed", { name: basename(path), error: backupError }));
    }
  }

  async function saveFile(forceDialog = false) {
    let target = filePath.value;

    if (!target || forceDialog) {
      const selected = await save({
        filters: [
          { name: "Markdown", extensions: ["md"] },
          { name: "All Files", extensions: ["*"] },
        ],
        defaultPath: filePath.value ?? "untitled.md",
      });

      if (!selected) {
        return;
      }

      target = selected;
    }

    status.value = t("status.saving");
    try {
      const saved = await invoke<MarkdownDocument>("write_markdown_file", {
        path: target,
        content: content.value,
        backup: loadPreferences().autoBackup,
      });
      filePath.value = saved.path;
      contentCache.set(saved.path, saved.content);
      diskContentByPath.value = { ...diskContentByPath.value, [saved.path]: saved.content };
      bumpCacheRevision();
      markSaved(saved.path);
      dirty.value = false;
      addToOpenTabs(saved.path);
      touchRecentFile(saved.path);
      await invoke("notify_file_saved", { path: saved.path });
      report("success", t("status.savedFile", { name: basename(saved.path) }));
      reportFailedBackup(saved);
      await refreshWorkspaceGitChangedPaths();
    } catch (error) {
      report("error", t("status.saveFailed", { error: String(error) }));
    }
  }

  function handleWorkspaceFileChanged(payload: WorkspaceFileChanged) {
    const { path, content: diskContent } = payload;
    // The same text again is our own save, or an app that only touched the file.
    if (diskContent !== diskContentByPath.value[path]) {
      changedOnDisk(path);
    }
    if (path in diskContentByPath.value) {
      diskContentByPath.value = { ...diskContentByPath.value, [path]: diskContent };
    }

    if (filePath.value !== path) {
      if (!isDirtyPath(path)) {
        contentCache.set(path, diskContent);
        bumpCacheRevision();
      }
      return;
    }

    if (diskContent === content.value) {
      return;
    }

    if (!dirty.value) {
      applyDiskContent(path, diskContent);
      report("info", t("status.reloadedFromDisk", { name: basename(path) }));
      return;
    }

    externalChange.value = { path, content: diskContent };
  }

  function keepExternalChanges() {
    externalChange.value = null;
    report("info", t("status.keptUnsaved"));
  }

  function reloadExternalChanges() {
    if (!externalChange.value) {
      return;
    }

    const { path, content: diskContent } = externalChange.value;
    applyDiskContent(path, diskContent);
    externalChange.value = null;
    report("info", t("status.reloadedFromDisk", { name: basename(path) }));
  }

  function migrateFilePath(from: string, to: string) {
    moveRead(from, to);
    if (contentCache.has(from)) {
      contentCache.set(to, contentCache.get(from) ?? "");
      contentCache.delete(from);
      bumpCacheRevision();
    }

    if (dirtyPathMap.value[from]) {
      const next = { ...dirtyPathMap.value };
      delete next[from];
      next[to] = true;
      dirtyPathMap.value = next;
    }

    if (from in diskContentByPath.value) {
      const { [from]: moved, ...rest } = diskContentByPath.value;
      diskContentByPath.value = { ...rest, [to]: moved! };
    }

    openTabs.value = openTabs.value.map((path) => (path === from ? to : path));

    if (filePath.value === from) {
      filePath.value = to;
      dirty.value = isDirtyPath(to);
    }
  }

  async function renameFile(from: string, newPath: string): Promise<boolean> {
    const trimmed = newPath.trim();
    if (!isValidRelativePath(trimmed)) {
      report("error", t("status.invalidFileName"));
      return false;
    }

    let to = "";
    if (trimmed.includes("/")) {
      if (!workspaceRoot.value) {
        report("error", t("status.invalidFileName"));
        return false;
      }
      to = `${workspaceRoot.value}/${trimmed}`;
    } else {
      const parent = dirname(from);
      to = parent ? `${parent}/${trimmed}` : trimmed;
    }

    if (to === from) {
      return true;
    }

    status.value = t("status.saving");
    try {
      const renamedPath = await invoke<string>("rename_markdown_path", { from, to });
      migrateFilePath(from, renamedPath);
      recentFiles.value = renameRecentFile(from, renamedPath);
      favouriteFiles.value = replaceFavouriteFilePath(from, renamedPath);
      await refreshWorkspaceTree();
      report("success", t("status.renamedFile", { name: basename(renamedPath) }));
      return true;
    } catch (error) {
      const message = String(error);
      report(
        "error",
        message.includes("Destination already exists")
          ? t("status.fileExists")
          : t("status.renameFailed", { error: message }),
      );
      return false;
    }
  }

  async function deleteFile(path: string) {
    const name = basename(path);
    try {
      await invoke("delete_markdown_path", { path });
      contentCache.delete(path);
      bumpCacheRevision();
      clearDirty(path);
      recentFiles.value = forgetRecentFile(path);
      favouriteFiles.value = removeFavouriteFile(path);
      removeFromOpenTabs(path);

      if (filePath.value === path) {
        // Forget it first, or opening the next file would save it as unsaved text.
        showNothing();
        const [nextTab] = openTabs.value;
        if (nextTab) {
          await openFileFromTree(nextTab);
        }
      }

      await refreshWorkspaceTree();
      report("info", t("status.deletedFile", { name }));
    } catch (error) {
      report("error", t("status.deleteFailed", { error: String(error) }));
    }
  }

  async function exportCurrentDocumentToHtml(site: RenderMarkdownOptions["site"] = null) {
    if (!filePath.value || content.value.trim().length === 0) {
      report("info", t("status.exportHtmlEmpty"));
      return;
    }

    const selected = await save({
      filters: [
        { name: "HTML", extensions: ["html", "htm"] },
        { name: "All Files", extensions: ["*"] },
      ],
      defaultPath: defaultHtmlExportPath(filePath.value),
    });

    if (!selected) {
      return;
    }

    status.value = t("status.exportingHtml");

    try {
      const docTitle = basename(filePath.value);
      const html = await buildHtmlDocument({
        title: docTitle.replace(/\.[^./]+$/, "") || docTitle,
        markdown: content.value,
        lang: document.documentElement.lang,
        workspaceFiles: workspaceFiles.value,
        currentFilePath: filePath.value,
        site,
      });
      const saved = await invoke<MarkdownDocument>("write_markdown_file", {
        path: selected,
        content: html,
        backup: false,
      });
      report("success", t("status.exportedHtml", { name: basename(saved.path) }));
    } catch (error) {
      if (error instanceof ExportHtmlDocumentError && error.message === "empty") {
        report("info", t("status.exportHtmlEmpty"));
        return;
      }

      report("error", t("status.exportHtmlFailed", { error: String(error) }));
    }
  }

  async function printCurrentDocument(site: RenderMarkdownOptions["site"] = null) {
    if (!filePath.value || content.value.trim().length === 0) {
      report("info", t("status.printEmpty"));
      return;
    }

    const docTitle = basename(filePath.value);
    status.value = t("status.printing");

    try {
      await printMarkdownDocument({
        title: docTitle,
        markdown: content.value,
        lang: document.documentElement.lang,
        workspaceFiles: workspaceFiles.value,
        currentFilePath: filePath.value,
        site,
      });
      status.value = t("status.printed", { name: docTitle });
    } catch (error) {
      if (error instanceof PrintDocumentError && error.message === "empty") {
        report("info", t("status.printEmpty"));
        return;
      }

      report("error", t("status.printFailed", { error: String(error) }));
    }
  }

  async function exportDocumentToc() {
    const toc = buildMarkdownToc(content.value);
    if (toc.length === 0) {
      report("info", t("status.exportTocEmpty"));
      return;
    }

    const selected = await save({
      filters: [
        { name: "Markdown", extensions: ["md"] },
        { name: "All Files", extensions: ["*"] },
      ],
      defaultPath: defaultTocExportPath(filePath.value),
    });

    if (!selected) {
      return;
    }

    try {
      await invoke<MarkdownDocument>("write_markdown_file", {
        path: selected,
        content: `${toc}\n`,
        backup: false,
      });
      report("success", t("status.exportedToc", { name: basename(selected) }));
    } catch (error) {
      report("error", t("status.exportTocFailed", { error: String(error) }));
    }
  }

  async function pushWorkspace(): Promise<boolean> {
    if (!workspaceRoot.value || !workspaceGitInfo.value) {
      report("info", t("git.syncNoRepo"));
      return false;
    }

    gitSyncing.value = "push";
    status.value = t("git.pushing");
    try {
      const summary = await invoke<string>("git_push_workspace", {
        workspacePath: workspaceRoot.value,
      });
      await refreshWorkspaceGitState();
      report("success", t("git.pushed", { summary }));
      return true;
    } catch (error) {
      report("error", t("git.pushFailed", { error: String(error) }), {
        label: t("notices.retry"),
        run: pushWorkspace,
      });
      return false;
    } finally {
      gitSyncing.value = null;
    }
  }

  async function pullWorkspace(): Promise<boolean> {
    if (!workspaceRoot.value || !workspaceGitInfo.value) {
      report("info", t("git.syncNoRepo"));
      return false;
    }

    gitSyncing.value = "pull";
    status.value = t("git.pulling");
    try {
      const summary = await invoke<string>("git_pull_workspace", {
        workspacePath: workspaceRoot.value,
      });
      await refreshWorkspaceTree();
      await refreshWorkspaceGitState();
      if (filePath.value && !dirty.value) {
        const doc = await invoke<MarkdownDocument>("read_markdown_file", { path: filePath.value });
        applyDiskContent(filePath.value, doc.content);
      }
      report("success", t("git.pulled", { summary }));
      return true;
    } catch (error) {
      report("error", t("git.pullFailed", { error: String(error) }));
      return false;
    } finally {
      gitSyncing.value = null;
    }
  }

  function workspaceAbsolutePath(relativePath: string): string | null {
    if (!workspaceRoot.value) {
      return null;
    }

    if (relativePath === ".") {
      return workspaceRoot.value;
    }

    const prefix = workspaceRoot.value.endsWith("/")
      ? workspaceRoot.value
      : `${workspaceRoot.value}/`;
    return `${prefix}${relativePath}`;
  }

  /**
   * Save changed files. One that fails is reported and stays unsaved; the rest are still saved.
   * True when all were saved.
   */
  async function saveChangedFiles(paths: string[]): Promise<boolean> {
    for (const path of paths) {
      const text = path === filePath.value ? content.value : (contentCache.get(path) ?? "");
      try {
        const saved = await invoke<MarkdownDocument>("write_markdown_file", {
          path,
          content: text,
          backup: loadPreferences().autoBackup,
        });
        await invoke("notify_file_saved", { path: saved.path });
        contentCache.set(saved.path, saved.content);
        diskContentByPath.value = { ...diskContentByPath.value, [saved.path]: saved.content };
        markSaved(saved.path);
        reportFailedBackup(saved);
      } catch (error) {
        report("error", t("status.saveFailed", { error: String(error) }));
      }
    }

    if (filePath.value && !dirtyPathMap.value[filePath.value]) {
      dirty.value = false;
    }

    bumpCacheRevision();
    await refreshWorkspaceGitChangedPaths();
    return !paths.some(isDirtyPath);
  }

  function saveAllChanges(): Promise<boolean> {
    return saveChangedFiles(Object.keys(dirtyPathMap.value));
  }

  function saveDirtyFilesForCommit(selectedRelativePaths: string[]): Promise<boolean> {
    const selected = new Set(selectedRelativePaths.map(workspaceAbsolutePath));
    return saveChangedFiles(Object.keys(dirtyPathMap.value).filter((path) => selected.has(path)));
  }

  async function commitWorkspace(message: string, files: string[]): Promise<boolean> {
    if (!workspaceRoot.value || !workspaceGitInfo.value) {
      report("info", t("git.commitNoRepo"));
      return false;
    }

    if (files.length === 0) {
      report("info", t("git.commitNoFilesSelected"));
      return false;
    }

    status.value = t("git.committing");
    try {
      if (!(await saveDirtyFilesForCommit(files))) {
        return false;
      }
      const result = await invoke<GitCommitResult>("git_commit_workspace", {
        workspacePath: workspaceRoot.value,
        message,
        files,
      });
      await refreshWorkspaceGitState();
      report("success", t("git.committed", { summary: result.summary }), {
        label: t("notices.pushNow"),
        run: pushWorkspace,
      });
      return true;
    } catch (error) {
      report("error", t("git.commitFailed", { error: String(error) }));
      return false;
    }
  }

  let unlisteners: UnlistenFn[] = [];

  function toggleFavourite(path: string) {
    favouriteFiles.value = toggleFavouriteFile(path);
  }

  watch(filePath, () => {
    void refreshBacklinks();
    void refreshFileGitAuthor();
  });

  onMounted(async () => {
    unlisteners = await Promise.all([
      listen("workspace-file-changed", async (event) => {
        handleWorkspaceFileChanged(event.payload as WorkspaceFileChanged);
        await refreshWorkspaceGitChangedPaths();
      }),
      listen("workspace-tree-changed", async (event) => {
        const payload = event.payload as WorkspaceTreeChanged;
        if (payload.root === workspaceRoot.value) {
          await refreshWorkspaceTree();
          await refreshWorkspaceGitChangedPaths();
        }
      }),
    ]);
  });

  // A commit made in another app changes no file, so ask again when mdHaus is in front.
  window.addEventListener("focus", refreshWorkspaceGitChangedPaths);

  onUnmounted(() => {
    window.removeEventListener("focus", refreshWorkspaceGitChangedPaths);
    unlisteners.forEach((unlisten) => unlisten());
    invoke("stop_workspace_watch").catch(() => undefined);
  });

  return {
    cacheRevision,
    content,
    dirty,
    dirtyPathMap,
    documentId,
    externalChange,
    filePath,
    fileTree,
    getCachedContents,
    isDirtyPath,
    keepExternalChanges,
    markAllRead,
    loadingPath,
    createNewFile,
    createNewFolder,
    suggestNewFolderName,
    deleteFile,
    openFile,
    openFileAt,
    openFileFromTree,
    openFolder,
    openRecentFolder,
    openRecentFile,
    openNextFile,
    openPreviousFile,
    exportCurrentDocumentToHtml,
    exportDocumentToc,
    printCurrentDocument,
    recentFiles,
    recentFolders,
    reloadExternalChanges,
    unread,
    commitWorkspace,
    closeFolder,
    readSources,
    refreshWorkspaceGitChangedPaths,
    pushWorkspace,
    pullWorkspace,
    gitSyncing,
    renameFile,
    saveAllChanges,
    saveFile,
    setContent,
    status,
    title,
    unsavedFiles,
    workspaceFiles,
    workspaceGitChangedPaths,
    saveStateFor,
    workspaceGitInfo,
    canPublishWorkspace,
    refreshWorkspaceGitState,
    saveDirtyFilesForCommit,
    fileGitAuthor,
    gitContributors,
    workspaceTags,
    tagsLoading,
    backlinks,
    backlinksLoading,
    closeTab,
    diskContentByPath,
    openTabs,
    refreshBacklinks,
    favouriteFiles,
    toggleFavourite,
    workspaceLabel,
    workspaceRoot,
  };
}
