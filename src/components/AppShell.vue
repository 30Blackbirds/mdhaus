<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, toRef, watch } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { openUrl } from "@tauri-apps/plugin-opener";
import { GTButton, GTConfirmDialog, useTheme } from "@grundtone/vue";
import { createCommands, NATIVE_MENU_COMMANDS } from "../commands/registry";
import { runCommand } from "../commands/types";
import { useAiApp } from "../composables/useAiApp";
import { useColorMode } from "../composables/useColorMode";
import { provideCommands } from "../composables/useCommands";
import { useCloseGuard } from "../composables/useCloseGuard";
import { useDocsSite } from "../composables/useDocsSite";
import { useEditorFontSize } from "../composables/useEditorFontSize";
import { useGithub } from "../composables/useGithub";
import type { NewRepository } from "../composables/useNewDocsRepository";
import type { SentRepository } from "../composables/useNewRepository";
import type { OpenedRepository } from "../composables/useOpenFromGithub";
import { useKeyboardShortcuts } from "../composables/useKeyboardShortcuts";
import type { MenuSection } from "../composables/useMenuSections";
import { useNotice } from "../composables/useNotice";
import { usePreferences } from "../composables/usePreferences";
import { useWorkspace } from "../composables/useWorkspace";
import { useI18n } from "../i18n/useI18n";
import type { LineRange } from "../lib/aiReference";
import { formatDocumentStats, getDocumentStats } from "../lib/documentStats";
import { exampleFiles, takeFirstStart } from "../lib/example";
import type { FileTemplateId } from "../lib/fileTemplates";
import { findHeadingLineNumber, findHeadingReference } from "../lib/headings";
import { markdownImageReference, readFileAsBytes, suggestImageDestination } from "../lib/imageDrop";
import { basename, relativePath } from "../lib/paths";
import { isExternalLink, resolveDocumentLink } from "../lib/vitepress/links";
import { WINDOW } from "../lib/window";
import { loadPaneLayout, savePaneLayout, type PaneLayout } from "../types/layout";
import {
  type DialogId,
  type DocumentTab,
  type LeftPanel,
} from "../types/shell";
import {
  DOCUMENT_PANEL_OPEN_KEY,
  FILES_SIDEBAR_OPEN_KEY,
  loadSidebarOpen,
  saveSidebarOpen,
} from "../types/sidebar";
import ActivityRail from "./ActivityRail.vue";
import AppDialog from "./AppDialog.vue";
import AppWindow from "./AppWindow.vue";
import ChooseAiModal from "./ChooseAiModal.vue";
import CommandPalette from "./CommandPalette.vue";
import CommitModal, { type CommitConfirmPayload } from "./CommitModal.vue";
import CopyPathButton from "./CopyPathButton.vue";
import DiffModal from "./DiffModal.vue";
import DiffView, { type DiffCompareMode } from "./DiffView.vue";
import DocumentBar from "./DocumentBar.vue";
import DocumentPanel from "./DocumentPanel.vue";
import ExternalChangeModal from "./ExternalChangeModal.vue";
import FilesPanel, { type FilesView } from "./FilesPanel.vue";
import GithubConnectModal from "./GithubConnectModal.vue";
import NewDocsModal from "./NewDocsModal.vue";
import OpenFromGithubModal from "./OpenFromGithubModal.vue";
import PublishFolderModal from "./PublishFolderModal.vue";
import GitPanel from "./GitPanel.vue";
import HelpModal from "./HelpModal.vue";
import NewsModal from "./NewsModal.vue";
import MarkdownEditor from "./MarkdownEditor.vue";
import MarkdownGuide from "./MarkdownGuide.vue";
import MarkdownPreview from "./MarkdownPreview.vue";
import NameDialog from "./NameDialog.vue";
import NewFileModal from "./NewFileModal.vue";
import NoticeToast from "./NoticeToast.vue";
import PdfModal from "./PdfModal.vue";
import SearchPanel from "./SearchPanel.vue";
import SelectionToolbar from "./SelectionToolbar.vue";
import SettingsModal from "./SettingsModal.vue";
import ShortcutsModal from "./ShortcutsModal.vue";
import SplitPane from "./SplitPane.vue";
import StartScreen from "./StartScreen.vue";
import StatusBar from "./StatusBar.vue";
import TagsPanel from "./TagsPanel.vue";
import TopBar from "./TopBar.vue";
import UnsavedChangesModal from "./UnsavedChangesModal.vue";

const { t, locale, setLocale } = useI18n();
const { setMode } = useTheme();
const { isDark } = useColorMode();
const { fontSize, canIncreaseFontSize, canDecreaseFontSize, increaseFontSize, decreaseFontSize } =
  useEditorFontSize();
const preferences = usePreferences();
const { notice, notify, dismiss } = useNotice();

const {
  backlinks,
  backlinksLoading,
  cacheRevision,
  closeFolder,
  closeTab,
  commitWorkspace,
  content,
  createNewFile,
  createNewFolder,
  deleteFile,
  dirty,
  dirtyPathMap,
  diskContentByPath,
  documentId,
  exportCurrentDocumentToHtml,
  exportDocumentToc,
  externalChange,
  favouriteFiles,
  markAllRead,
  fileGitAuthor,
  filePath,
  fileTree,
  getCachedContents,
  gitContributors,
  gitSyncing,
  keepExternalChanges,
  loadingPath,
  openFile,
  openFileAt,
  openFileFromTree,
  openFolder,
  openNextFile,
  openPreviousFile,
  openRecentFile,
  openRecentFolder,
  openTabs,
  printCurrentDocument,
  pullWorkspace,
  pushWorkspace,
  readSources,
  recentFiles,
  recentFolders,
  refreshBacklinks,
  refreshWorkspaceGitChangedPaths,
  reloadExternalChanges,
  renameFile,
  saveAllChanges,
  saveFile,
  saveStateFor,
  setContent,
  status,
  suggestNewFolderName,
  tagsLoading,
  title,
  toggleFavourite,
  unread,
  unsavedFiles,
  workspaceFiles,
  workspaceGitChangedPaths,
  workspaceGitInfo,
  canPublishWorkspace,
  refreshWorkspaceGitState,
  saveDirtyFilesForCommit,
  workspaceLabel,
  workspaceRoot,
  workspaceTags,
} = useWorkspace({ notify });

const { site, openPageSite } = useDocsSite({ fileTree, workspaceFiles, filePath });
const ai = useAiApp({
  preferences,
  workspaceRoot,
  notify,
  readText: (path) =>
    (path === filePath.value ? content.value : getCachedContents()[path]) ??
    invoke<{ content: string }>("read_markdown_file", { path }).then((file) => file.content),
  askForApp: (goOn) => {
    afterAiChoice = goOn;
    openDialog("chooseAi");
  },
});
const github = useGithub({ notify });

// --- What is on screen

const closeGuard = useCloseGuard({ unsavedFiles, saveAllChanges });
const { asking: askingToClose, saving: savingBeforeClose } = closeGuard;

const editorRef = ref<InstanceType<typeof MarkdownEditor> | null>(null);
const previewRef = ref<InstanceType<typeof MarkdownPreview> | null>(null);
const searchRef = ref<InstanceType<typeof SearchPanel> | null>(null);

const layout = ref<PaneLayout>(loadPaneLayout());
const leftPanel = ref<LeftPanel>("files");
const filesView = ref<FilesView | null>(null);
const leftPanelOpen = ref(loadSidebarOpen(FILES_SIDEBAR_OPEN_KEY));
const documentTab = ref<DocumentTab>("outline");
const documentPanelOpen = ref(loadSidebarOpen(DOCUMENT_PANEL_OPEN_KEY));
const searchQuery = ref("");
const activeTag = ref<string | null>(null);
const readOnly = ref(false);
const focusMode = ref(false);
const paletteOpen = ref(false);
const selection = ref<LineRange | null>(null);

watch(layout, savePaneLayout);
watch(workspaceRoot, () => (filesView.value = null));
watch(leftPanelOpen, (open) => saveSidebarOpen(FILES_SIDEBAR_OPEN_KEY, open));
watch(documentPanelOpen, (open) => saveSidebarOpen(DOCUMENT_PANEL_OPEN_KEY, open));

const hasFile = computed(() => filePath.value !== null);
const suggestions = computed(() =>
  preferences.suggestSyntax
    ? {
        files: workspaceFiles.value,
        tags: workspaceTags.value,
        workspaceRoot: workspaceRoot.value,
        currentFilePath: filePath.value,
        t,
      }
    : null,
);
const hasWorkspace = computed(() => workspaceRoot.value !== null);
const isEmpty = computed(() => !hasFile.value && !hasWorkspace.value);
/** Reading and focus mode: the text is all there is on the screen. */
const textOnly = computed(() => readOnly.value || focusMode.value);
const visibleLayout = computed<PaneLayout>(() => {
  if (focusMode.value) {
    return "editor";
  }
  return readOnly.value ? "preview" : layout.value;
});
/** The file whose changes are shown in place of its editor and preview. */
const diffPath = ref<string | null>(null);
const diffMode = ref<DiffCompareMode>("disk");
const showingDiff = computed(() => diffPath.value !== null && diffPath.value === filePath.value);
const showDocumentPanel = computed(
  () => hasFile.value && documentPanelOpen.value && !textOnly.value,
);
const showSelectionToolbar = computed(
  () =>
    selection.value !== null &&
    visibleLayout.value !== "preview" &&
    !focusMode.value &&
    !showingDiff.value,
);
const stats = computed(() => formatDocumentStats(getDocumentStats(content.value), t));

watch(
  title,
  (value) => {
    getCurrentWindow().setTitle(value).catch(() => undefined);
  },
  { immediate: true },
);

watch(hasFile, (open) => {
  if (!open) {
    readOnly.value = false;
    focusMode.value = false;
  }
});

watch(filePath, (path) => {
  if (diffPath.value !== path) {
    closeDiff();
  }
});

watch(workspaceRoot, () => {
  activeTag.value = null;
  searchQuery.value = "";
});

watch(
  [showDocumentPanel, documentTab, filePath],
  ([open, tab]) => {
    if (open && tab === "links") {
      void refreshBacklinks();
    }
  },
);

function setLayout(next: PaneLayout) {
  closeDiff();
  layout.value = next;
  readOnly.value = false;
  focusMode.value = false;
}

const editorTitle = computed(() =>
  filePath.value ? relativePath(filePath.value, workspaceRoot.value).split("/").filter(Boolean).join(" / ") : "",
);

const closeLabels = computed(() => {
  if (focusMode.value) {
    return { editor: t("focusMode.exit"), preview: "" };
  }
  if (visibleLayout.value === "split") {
    return { editor: t("topBar.hideEditor"), preview: t("topBar.hidePreview") };
  }
  const close = t("files.closeTab", { name: basename(filePath.value ?? "") });
  return { editor: close, preview: close };
});

/** The close box hides its own window while there are two, and closes the file when it is alone. */
function closePane(pane: "editor" | "preview") {
  if (focusMode.value) {
    focusMode.value = false;
  } else if (visibleLayout.value === "split") {
    setLayout(pane === "editor" ? "preview" : "editor");
  } else if (filePath.value) {
    closeTab(filePath.value);
  }
}

function toggleReadOnly() {
  closeDiff();
  focusMode.value = false;
  readOnly.value = !readOnly.value;
  if (readOnly.value) {
    // The arrow keys and the space bar scroll at once.
    void nextTick(() => previewRef.value?.focus());
  }
}

// The button took the focus: give it back, so the arrow keys go on from the same place.
watch(
  () => preferences.readingAid,
  () => {
    if (readOnly.value) {
      void nextTick(() => previewRef.value?.focus());
    }
  },
);

function leaveTextOnly() {
  readOnly.value = false;
  focusMode.value = false;
}

function toggleFocusMode() {
  closeDiff();
  readOnly.value = false;
  focusMode.value = !focusMode.value;
}

function showLeftPanel(panel: LeftPanel) {
  leaveTextOnly();
  leftPanel.value = panel;
  leftPanelOpen.value = true;
  if (panel === "search") {
    void nextTick(() => searchRef.value?.focus());
  }
}

function toggleLeftPanel(panel: LeftPanel = leftPanel.value) {
  if (leftPanelOpen.value && leftPanel.value === panel && !textOnly.value) {
    leftPanelOpen.value = false;
  } else {
    showLeftPanel(panel);
  }
}

function showDocumentTab(tab: DocumentTab) {
  leaveTextOnly();
  documentTab.value = tab;
  documentPanelOpen.value = true;
}

const syntaxOpen = computed(() => showDocumentPanel.value && documentTab.value === "syntax");

function toggleSyntax() {
  if (syntaxOpen.value) {
    documentPanelOpen.value = false;
  } else {
    showDocumentTab("syntax");
  }
}

// --- Files

const favouritePaths = computed(() =>
  Object.fromEntries(favouriteFiles.value.map((path) => [path, true])),
);
const favouritesInTree = computed(() =>
  workspaceFiles.value.filter((path) => favouritePaths.value[path]),
);
const tagPaths = computed(() => {
  const entry = workspaceTags.value.find((candidate) => candidate.tag === activeTag.value);
  return entry ? new Set(entry.paths) : null;
});
const paletteFiles = computed(() =>
  workspaceFiles.value.map((path) => ({
    path,
    name: basename(path),
    relativePath: relativePath(path, workspaceRoot.value),
  })),
);

function fileActions(path: string): MenuSection[] {
  return [
    {
      items: [
        { label: t("files.copyRelativePath"), icon: "copy", run: () => ai.copyPath(path) },
        { label: t("files.copyFullPath"), icon: "copy", run: () => ai.copyPath(path, true) },
        {
          label: t("ai.send", { app: ai.appName.value }),
          icon: "send",
          run: () => ai.send(path),
        },
      ],
    },
    {
      items: [
        {
          label: t(favouritePaths.value[path] ? "files.removeFavourite" : "files.addFavourite"),
          run: () => toggleFavourite(path),
        },
        { label: t("files.rename"), icon: "pencil", run: () => openDialog("rename", path) },
        {
          label: t("files.delete"),
          icon: "trash",
          danger: true,
          run: () => openDialog("delete", path),
        },
      ],
    },
  ];
}

/** Opens a file to read or edit it, also when its changes are on screen. */
function openDocument(path: string): Promise<boolean> {
  closeDiff();
  return openFileFromTree(path);
}

async function openSearchResult(path: string, line: number | null) {
  if ((await openDocument(path)) && line !== null) {
    await goToLine(line);
  }
}

/** Shows a line in the editor, which has to be on screen first. */
async function goToLine(line: number) {
  closeDiff();
  if (visibleLayout.value === "preview") {
    if (readOnly.value) {
      return;
    }
    layout.value = "split";
  }
  await nextTick();
  editorRef.value?.scrollToLine(line);
}

async function onImageDrop(file: File) {
  if (!workspaceRoot.value) {
    notify("error", t("status.chooseFolderFirst"));
    return;
  }

  const first = suggestImageDestination(file.name, workspaceRoot.value, filePath.value);
  const dot = first.lastIndexOf(".");
  const [stem, extension] = dot === -1 ? [first, ""] : [first.slice(0, dot), first.slice(dot)];

  // A file with the name may exist already: try name-1, name-2 and so on.
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const path = attempt === 0 ? first : `${stem}-${attempt}${extension}`;
    try {
      const saved = await invoke<string>("write_binary_file", {
        path,
        bytes: await readFileAsBytes(file),
      });
      editorRef.value?.insertTextAtCursor(`\n${markdownImageReference(saved, filePath.value)}\n`);
      notify("success", t("status.insertedImage", { name: basename(saved) }));
      return;
    } catch (error) {
      if (!String(error).includes("exists")) {
        notify("error", t("status.imageDropFailed", { error: String(error) }));
        return;
      }
    }
  }
  notify("error", t("status.imageDropFailed", { error: t("status.fileExists") }));
}

// --- Editor and preview

function onEditorScroll(ratio: number) {
  if (visibleLayout.value === "split") {
    previewRef.value?.setScrollRatio(ratio);
  }
}

function onPreviewScroll(ratio: number) {
  if (visibleLayout.value === "split") {
    editorRef.value?.setScrollRatio(ratio);
  }
}

async function goToHeading(id: string) {
  if (showingDiff.value) {
    closeDiff();
    await nextTick();
  }
  previewRef.value?.scrollToHeading(id);
  const line = findHeadingLineNumber(content.value, id);
  if (line !== null && visibleLayout.value !== "preview") {
    void goToLine(line);
  }
}

async function openWikilink({ path, heading }: { path: string; heading: string | null }) {
  if (!(await openDocument(path))) {
    wikilinkMissing(basename(path));
    return;
  }

  await nextTick();
  const target = heading ? findHeadingReference(content.value, heading) : null;
  if (target) {
    editorRef.value?.scrollToLine(target.line);
    previewRef.value?.scrollToHeading(target.id);
  }
}

async function followLink(href: string) {
  if (isExternalLink(href)) {
    await openUrl(href).catch(() => linkMissing(href));
    return;
  }
  if (href.startsWith("#")) {
    const heading = findHeadingReference(content.value, decodeURI(href.slice(1)));
    if (heading) {
      void goToHeading(heading.id);
    }
    return;
  }
  const link = resolveDocumentLink(href, {
    root: openPageSite.value?.root ?? workspaceRoot.value,
    currentFile: filePath.value,
    files: workspaceFiles.value,
  });
  if (link) {
    await openWikilink(link);
  } else {
    linkMissing(href);
  }
}

function linkMissing(link: string) {
  notify("error", t("status.linkNotFound", { link }));
}

function wikilinkMissing(name: string) {
  notify("error", t("status.wikilinkNotFound", { name }));
}

// --- Dialogs

const dialog = ref<DialogId | null>(null);
/** The file a rename or delete dialog is about; it need not be the open one. */
const dialogPath = ref("");
/** The external change dialog steps aside while its difference is shown. */
const comparingExternalChange = ref(false);
const committing = ref(false);

function openDialog(id: DialogId, path = filePath.value ?? "") {
  dialogPath.value = path;
  dialog.value = id;
}

function closeDialog() {
  dialog.value = null;
}

watch(externalChange, () => {
  comparingExternalChange.value = false;
});

async function confirmRename(name: string) {
  if (await renameFile(dialogPath.value, name)) {
    closeDialog();
  }
}

async function confirmNewFolder(name: string) {
  if (await createNewFolder(name)) {
    closeDialog();
  }
}

/** What the user was about to do when they had to choose an AI first. */
let afterAiChoice: () => unknown = () => undefined;

function aiChosen() {
  closeDialog();
  return afterAiChoice();
}

/** What the user was about to do when they had to connect first. */
type GithubGoal = "settings" | "newDocs" | "openFromGithub" | "publishFolder";
const githubGoal = ref<GithubGoal>("settings");

function connectGithub(goal: GithubGoal) {
  githubGoal.value = goal;
  openDialog("githubConnect");
}

function githubConnected(login: string) {
  github.connected(login);
  openDialog(githubGoal.value);
  // The other dialogs show the account, and the message would cover their buttons.
  if (githubGoal.value === "settings") {
    notify("success", t("github.connected", { login }));
  }
}

function closeGithubConnect() {
  if (githubGoal.value === "settings") {
    openDialog("settings");
  } else {
    closeDialog();
  }
}

function openGithubDialog(goal: GithubGoal) {
  if (github.login) {
    openDialog(goal);
  } else {
    connectGithub(goal);
  }
}

async function repositoryOpened({ folder, isNew }: OpenedRepository) {
  closeDialog();
  await openRecentFolder(folder);
  if (isNew) {
    notify("success", t("github.open.cloned", { name: basename(folder) }));
  }
}

async function openExample() {
  const files = exampleFiles(locale.value, commands, t);
  try {
    const folder = await invoke<string>("prepare_example", { name: t("start.title"), files });
    await openRecentFolder(folder);
    await openFileFromTree(`${folder}/${files[0]!.path}`);
  } catch (error) {
    notify("error", t("start.exampleFailed", { error: String(error) }));
  }
}

async function docsRepositoryCreated({ folder, frontPage, pushError }: NewRepository) {
  closeDialog();
  await openRecentFolder(folder);
  await openFileFromTree(frontPage);
  tellIfSent("github.new.created", basename(folder), pushError);
}

async function folderPublished({ pushError }: SentRepository) {
  closeDialog();
  await refreshWorkspaceGitState();
  tellIfSent("github.publish.published", basename(workspaceRoot.value ?? ""), pushError);
}

function tellIfSent(sentKey: string, name: string, pushError: string | null) {
  if (pushError === null) {
    notify("success", t(sentKey, { name }));
  } else {
    notify("error", t("github.new.createdNotSent", { name, error: pushError }), {
      label: t("notices.retry"),
      run: pushWorkspace,
    });
  }
}

function confirmNewFile(template: FileTemplateId) {
  closeDialog();
  void createNewFile(template);
}

const deleteMessage = computed(() => {
  const message = t("files.deleteConfirmBody", { name: basename(dialogPath.value) });
  return dirtyPathMap.value[dialogPath.value]
    ? `${message} ${t("files.deleteDirtyBody")}`
    : message;
});

function confirmDelete() {
  closeDialog();
  void deleteFile(dialogPath.value);
}

function confirmPdf() {
  closeDialog();
  void printCurrentDocument(openPageSite.value);
}

function showDiff() {
  // A saved file has no difference to the disk, so the last commit is what to compare with.
  diffMode.value = !dirty.value && workspaceGitInfo.value ? "head" : "disk";
  readOnly.value = false;
  focusMode.value = false;
  diffPath.value = filePath.value;
}

function closeDiff() {
  diffPath.value = null;
}

async function openFileDiff(path: string) {
  if (await openFileFromTree(path)) {
    showDiff();
  }
}

// --- Git

const changedFiles = computed(() =>
  [
    ...new Set([
      ...Object.keys(workspaceGitChangedPaths.value),
      ...Object.keys(dirtyPathMap.value).filter((path) => dirtyPathMap.value[path]),
    ]),
  ].sort((left, right) => left.localeCompare(right)),
);
const commitFiles = computed(() =>
  Object.keys(workspaceGitChangedPaths.value)
    .map((path) => (path === workspaceRoot.value ? "." : relativePath(path, workspaceRoot.value)))
    .sort((left, right) => left.localeCompare(right)),
);

async function openCommit() {
  await refreshWorkspaceGitChangedPaths();
  openDialog("commit");
}

async function confirmCommit({ message, files }: CommitConfirmPayload) {
  committing.value = true;
  try {
    if (await commitWorkspace(message, files)) {
      closeDialog();
    }
  } finally {
    committing.value = false;
  }
}

// --- Commands

/** Esc: dialogs and menus close themselves, then the changes, then focus mode and reading mode. */
function closeOverlay(): boolean {
  if (paletteOpen.value) {
    paletteOpen.value = false;
  } else if (showingDiff.value) {
    closeDiff();
  } else if (focusMode.value) {
    focusMode.value = false;
  } else if (readOnly.value) {
    toggleReadOnly();
  } else {
    return false;
  }
  return true;
}

/** Commands that act on the open file are disabled without one. */
const withFile = (action: (path: string) => unknown) => () =>
  filePath.value ? action(filePath.value) : undefined;

const commands = createCommands({
  hasFile,
  hasWorkspace,
  hasGitRepo: computed(() => workspaceGitInfo.value !== null),
  hasGitHub: computed(() => Boolean(workspaceGitInfo.value?.githubUrl)),
  canPublish: canPublishWorkspace,
  hasChanges: computed(() => commitFiles.value.length > 0),
  gitIdle: computed(() => gitSyncing.value === null),
  isFavourite: computed(() => Boolean(filePath.value && favouritePaths.value[filePath.value])),
  canIncreaseFontSize,
  canDecreaseFontSize,
  focusMode,
  readOnly,
  leftPanelOpen,
  documentPanelOpen: showDocumentPanel,
  syntaxOpen,
  aiAppName: ai.appName,
  aiCanOpen: ai.canOpen,
  spellcheck: toRef(preferences, "spellcheck"),
  suggestSyntax: toRef(preferences, "suggestSyntax"),
  autoBackup: toRef(preferences, "autoBackup"),
  readingAid: toRef(preferences, "readingAid"),
  paletteOpen,
  openFile,
  save: () => saveFile(false),
  saveAs: () => saveFile(true),
  openNextFile,
  openPreviousFile,
  toggleFavourite: withFile(toggleFavourite),
  copyRelativePath: withFile((path) => ai.copyPath(path)),
  copyFullPath: withFile((path) => ai.copyPath(path, true)),
  sendToAi: withFile((path) => ai.send(path, selection.value)),
  copyAiReference: withFile((path) => ai.copyReference(path, selection.value)),
  copyAiText: withFile((path) => ai.copyText(path, selection.value)),
  openInAiApp: withFile((path) => ai.openInApp(path, selection.value)),
  openFolder,
  closeFolder,
  newDocsRepository: () => openGithubDialog("newDocs"),
  openExample,
  openFromGithub: () => openGithubDialog("openFromGithub"),
  find: async () => {
    if (showingDiff.value) {
      closeDiff();
      await nextTick();
    }
    if (visibleLayout.value === "preview") {
      setLayout("split");
      await nextTick();
    }
    editorRef.value?.openSearch();
  },
  setLayout,
  toggleReadOnly,
  toggleFocusMode,
  toggleLeftPanel: () => toggleLeftPanel(),
  showLeftPanel,
  toggleDocumentPanel: () => {
    documentPanelOpen.value = !documentPanelOpen.value;
  },
  showDocumentTab,
  toggleSyntax,
  openDialog: (id) => openDialog(id),
  showDiff: () => (showingDiff.value ? closeDiff() : showDiff()),
  commit: openCommit,
  push: pushWorkspace,
  pull: pullWorkspace,
  openGitHub: () => {
    const url = workspaceGitInfo.value?.githubUrl;
    return url ? openUrl(url) : undefined;
  },
  publishFolder: () => openGithubDialog("publishFolder"),
  print: () => printCurrentDocument(openPageSite.value),
  exportHtml: () => exportCurrentDocumentToHtml(openPageSite.value),
  exportToc: exportDocumentToc,
  increaseFontSize,
  decreaseFontSize,
  setTheme: setMode,
  setLocale,
  closeOverlay,
});

provideCommands({ commands, run: runCommand });

const modalOpen = computed(
  () => dialog.value !== null || externalChange.value !== null || askingToClose.value,
);

useKeyboardShortcuts(commands, (command) => {
  // The palette and dialogs are modal: while one is open, shortcuts must not act behind it.
  const blocked = modalOpen.value || (paletteOpen.value && command.palette !== false);
  return blocked || runCommand(command);
});

/** Opens what was chosen in Finder. Behind a dialog it waits, as the dialog is about the open file. */
async function openFromFinder(): Promise<boolean> {
  if (modalOpen.value) {
    return false;
  }
  const paths = await invoke<string[] | null>("take_opened_files").catch(() => null);
  for (const path of paths ?? []) {
    closeDiff();
    await openFileAt(path);
  }
  return Boolean(paths?.length);
}

watch(modalOpen, (open) => {
  if (!open) {
    void openFromFinder();
  }
});

let menuUnlisteners: UnlistenFn[] = [];

onMounted(async () => {
  menuUnlisteners = await Promise.all([
    listen("files-opened", openFromFinder),
    ...Object.entries(NATIVE_MENU_COMMANDS).map(([event, id]) =>
      listen(event, () => {
        const command = commands.find((candidate) => candidate.id === id);
        if (command && !modalOpen.value) {
          runCommand(command);
        }
      }),
    ),
  ]);
  if (!(await openFromFinder()) && takeFirstStart()) {
    await openExample();
  }
});

onUnmounted(() => {
  menuUnlisteners.forEach((unlisten) => unlisten());
});
</script>

<template>
  <div class="shell" :class="{ 'shell--focus': focusMode, 'shell--reading': readOnly }">
    <TopBar
      v-if="!textOnly"
      :dark="isDark"
      :empty="isEmpty"
      :workspace-root="workspaceRoot"
      :branch="workspaceGitInfo?.branch ?? null"
      :file-path="filePath"
      :recent-folders="recentFolders"
      @open-recent-folder="openRecentFolder"
    />

    <DocumentBar
      v-if="!isEmpty && !textOnly"
      :tabs="openTabs"
      :active-path="filePath"
      :save-state="saveStateFor"
      :dirty="dirty"
      :layout="showingDiff ? null : visibleLayout"
      :has-git="workspaceGitInfo !== null"
      :changed-count="commitFiles.length"
      @select="openDocument"
      @close="closeTab"
    />

    <div class="shell__body">
      <template v-if="!textOnly">
        <ActivityRail
          :active="leftPanelOpen ? leftPanel : null"
          :counts="{ files: unread.size, git: changedFiles.length }"
          @toggle="toggleLeftPanel"
        />

        <aside v-if="leftPanelOpen" class="shell__left" :aria-label="t(`panels.${leftPanel}`)">
          <div v-if="!workspaceRoot" class="shell__no-folder">
            <strong>{{ t("panels.noFolderTitle") }}</strong>
            <p class="mh-hint">{{ t("panels.noFolderText") }}</p>
            <GTButton size="sm" @click="openFolder">{{ t("toolbar.openFolder") }}</GTButton>
          </div>
          <FilesPanel
            v-else-if="leftPanel === 'files'"
            :key="workspaceRoot"
            :workspace-root="workspaceRoot"
            v-model:view="filesView"
            :file-tree="fileTree"
            :site="site"
            :active-path="filePath"
            :loading-path="loadingPath"
            :save-state="saveStateFor"
            :unread="unread"
            :has-git="workspaceGitInfo !== null"
            :favourite-paths="favouritePaths"
            :favourites="favouritesInTree"
            :recent-files="recentFiles"
            :tag="activeTag"
            :tag-paths="tagPaths"
            :file-actions="fileActions"
            @select="openDocument"
            @open-recent="openRecentFile"
            @clear-tag="activeTag = null"
            @mark-all-read="markAllRead"
          />
          <SearchPanel
            v-else-if="leftPanel === 'search'"
            ref="searchRef"
            v-model:query="searchQuery"
            :workspace-root="workspaceRoot"
            :workspace-files="workspaceFiles"
            :cache-revision="cacheRevision"
            :get-cached-contents="getCachedContents"
            :read-sources="readSources"
            @select="openSearchResult"
          />
          <GitPanel
            v-else-if="leftPanel === 'git'"
            :info="workspaceGitInfo"
            :workspace-root="workspaceRoot"
            :changed-files="changedFiles"
            :active="showingDiff ? filePath : null"
            :save-state="saveStateFor"
            :contributors="gitContributors"
            :syncing="gitSyncing"
            @open-diff="openFileDiff"
          />
          <TagsPanel
            v-else
            v-model:active="activeTag"
            :tags="workspaceTags"
            :loading="tagsLoading"
            @choose="$event && showLeftPanel('files')"
          />
        </aside>
      </template>

      <main v-if="isEmpty" class="shell__main desk">
        <StartScreen
          :dark="isDark"
          :recent-folders="recentFolders"
          :github-login="github.login"
          @open-recent-folder="openRecentFolder"
        />
      </main>
      <main v-else class="shell__main desk">
        <div v-if="!hasFile" class="shell__no-file">
          <h2>{{ t("noDocument.title") }}</h2>
          <p class="mh-hint">{{ t("noDocument.text") }}</p>
          <GTButton size="sm" :disabled="!hasWorkspace" @click="openDialog('newFile')">
            {{ t("files.newFileTitle") }}
          </GTButton>
        </div>

        <div v-if="showingDiff && filePath" class="shell__document">
          <AppWindow
            :title="t('diff.title', { name: editorTitle })"
            :close-label="t('diff.close')"
            @close="closeDiff"
          >
            <DiffView
              :key="filePath"
              class="shell__diff"
              :file-path="filePath"
              :editor-content="content"
              :disk-content="diskContentByPath[filePath] ?? ''"
              :git="workspaceGitInfo"
              :initial-mode="diffMode"
            />
          </AppWindow>
        </div>

        <!-- Kept while no file is open, so the editor is not built again for every first file. -->
        <div v-show="hasFile && !showingDiff" class="shell__document">
          <SplitPane :layout="visibleLayout">
            <template #left>
              <AppWindow :title="editorTitle" :close-label="closeLabels.editor" @close="closePane('editor')">
                <template #actions>
                  <CopyPathButton :name="basename(filePath ?? '')" />
                </template>
                <MarkdownEditor
                  ref="editorRef"
                  :model-value="content"
                  :document-id="documentId"
                  :readonly="readOnly || !hasFile"
                  :spellcheck="preferences.spellcheck"
                  :suggestions="suggestions"
                  @update:model-value="setContent"
                  @scroll="onEditorScroll"
                  @selection="selection = $event"
                  @image-drop="onImageDrop"
                />
              </AppWindow>
            </template>
            <template #right>
              <AppWindow
                :title="t('topBar.preview')"
                :close-label="closeLabels.preview"
                @close="closePane('preview')"
              >
                <MarkdownPreview
                  ref="previewRef"
                  :source="content"
                  :workspace-files="workspaceFiles"
                  :current-file-path="filePath"
                  :site="openPageSite"
                  :reading-aid="readOnly && preferences.readingAid"
                  @scroll="onPreviewScroll"
                  @heading-click="goToHeading"
                  @wikilink-click="openWikilink"
                  @wikilink-missing="wikilinkMissing"
                  @link-click="followLink"
                />
              </AppWindow>
            </template>
          </SplitPane>
          <SelectionToolbar
            v-if="showSelectionToolbar && selection && filePath"
            :lines="selection"
            :reference="ai.referenceTo(filePath, selection)"
            :as-text="ai.asText.value"
            :can-open="ai.canOpen.value"
          />
        </div>

        <template v-if="focusMode">
          <span class="shell__focus-stats">{{ stats }}</span>
          <GTButton class="shell__focus-exit" size="sm" variant="outlined" @click="focusMode = false">
            {{ t("focusMode.exit") }}
          </GTButton>
        </template>
        <div v-if="readOnly" class="shell__reading-actions">
          <button type="button" class="mh-button" @click="preferences.readingAid = !preferences.readingAid">
            {{ t(preferences.readingAid ? "readMode.aidOff" : "readMode.aid") }}
          </button>
          <button type="button" class="mh-button" @click="toggleReadOnly">{{ t("readMode.exit") }}</button>
        </div>
      </main>

      <DocumentPanel
        v-if="filePath && !textOnly"
        v-model:tab="documentTab"
        v-model:open="documentPanelOpen"
        class="shell__document-panel"
        :file-path="filePath"
        :workspace-root="workspaceRoot"
        :source="content"
        :backlinks="backlinks"
        :backlinks-loading="backlinksLoading"
        @go-to-heading="goToHeading"
        @open-file="openDocument"
        @apply-source="setContent"
        @open-syntax-guide="openDialog('syntaxGuide')"
      />
    </div>

    <StatusBar
      v-if="!textOnly"
      :branch="workspaceGitInfo?.branch ?? null"
      :local-only="canPublishWorkspace"
      :changed-count="changedFiles.length"
      :file-path="filePath"
      :workspace-root="workspaceRoot"
      :source="content"
      :save-state="filePath ? saveStateFor(filePath) : null"
      :author="fileGitAuthor"
      :auto-backup="preferences.autoBackup"
      :font-size="fontSize"
      :status="status"
    />

    <CommandPalette
      v-model:open="paletteOpen"
      :commands="commands"
      :files="paletteFiles"
      @run="runCommand"
      @open-file="openDocument"
    />

    <ExternalChangeModal
      v-if="externalChange && !comparingExternalChange"
      :change="externalChange"
      @reload="reloadExternalChanges"
      @keep="keepExternalChanges"
      @show-diff="comparingExternalChange = true"
    />
    <DiffModal
      v-else-if="externalChange"
      :file-path="externalChange.path"
      :editor-content="content"
      :disk-content="externalChange.content"
      @close="comparingExternalChange = false"
    />
    <CommitModal
      v-else-if="dialog === 'commit'"
      :workspace-label="workspaceLabel"
      :files="commitFiles"
      :committing="committing"
      @close="closeDialog"
      @confirm="confirmCommit"
    />
    <NewFileModal v-else-if="dialog === 'newFile'" @close="closeDialog" @confirm="confirmNewFile" />
    <NameDialog
      v-else-if="dialog === 'newFolder'"
      key="new-folder"
      :title="t('files.createFolderTitle')"
      :label="t('files.createFolderLabel')"
      :confirm-label="t('files.createFolderConfirm')"
      :initial-value="suggestNewFolderName()"
      :width="420"
      @close="closeDialog"
      @confirm="confirmNewFolder"
    />
    <NameDialog
      v-else-if="dialog === 'rename'"
      key="rename"
      :title="t('files.renameTitle')"
      :label="t('files.renameLabel')"
      :confirm-label="t('files.renameConfirm')"
      :initial-value="relativePath(dialogPath, workspaceRoot)"
      :hint="t('files.renameHint', { name: basename(dialogPath) })"
      @close="closeDialog"
      @confirm="confirmRename"
    />
    <ChooseAiModal v-else-if="dialog === 'chooseAi'" :ai="ai" @close="closeDialog" @chosen="aiChosen" />
    <PdfModal v-else-if="dialog === 'pdf'" @close="closeDialog" @confirm="confirmPdf" />
    <SettingsModal
      v-else-if="dialog === 'settings'"
      v-model:preferences="preferences"
      :ai="ai"
      :github="github"
      :example-reference="ai.referenceTo(filePath ?? 'notes/meeting.md', selection ?? { from: 19, to: 23 })"
      @close="closeDialog"
      @show-shortcuts="openDialog('shortcuts')"
      @show-guide="openDialog('guide')"
      @connect-github="connectGithub('settings')"
    />
    <GithubConnectModal
      v-else-if="dialog === 'githubConnect'"
      @close="closeGithubConnect"
      @connected="githubConnected"
    />
    <NewDocsModal
      v-else-if="dialog === 'newDocs' && github.login"
      :login="github.login"
      @close="closeDialog"
      @created="docsRepositoryCreated"
      @signed-out="connectGithub('newDocs')"
    />
    <OpenFromGithubModal
      v-else-if="dialog === 'openFromGithub'"
      :recent-folders="recentFolders"
      @close="closeDialog"
      @opened="repositoryOpened"
      @signed-out="connectGithub('openFromGithub')"
    />
    <PublishFolderModal
      v-else-if="dialog === 'publishFolder' && github.login && workspaceRoot"
      :login="github.login"
      :folder="workspaceRoot"
      :save="saveDirtyFilesForCommit"
      @close="closeDialog"
      @published="folderPublished"
      @signed-out="connectGithub('publishFolder')"
    />
    <ShortcutsModal v-else-if="dialog === 'shortcuts'" :commands="commands" @close="closeDialog" />
    <HelpModal v-else-if="dialog === 'guide'" :commands="commands" @close="closeDialog" />
    <NewsModal v-else-if="dialog === 'news'" @close="closeDialog" />
    <AppDialog
      v-else-if="dialog === 'syntaxGuide'"
      :title="t('syntax.title')"
      :width="760"
      @close="closeDialog"
    >
      <MarkdownGuide :show-header="false" />
    </AppDialog>

    <!-- Not part of the chain above: closing can be asked for while another dialog is open. -->
    <UnsavedChangesModal
      v-if="askingToClose"
      :files="unsavedFiles"
      :saving="savingBeforeClose"
      @cancel="closeGuard.cancel"
      @discard="closeGuard.discard"
      @save="closeGuard.saveAndClose"
    />
    <GTConfirmDialog
      v-bind="WINDOW"
      :open="dialog === 'delete'"
      :title="t('files.deleteConfirmTitle')"
      :message="deleteMessage"
      :confirm-label="t('files.deleteConfirm')"
      :cancel-label="t('files.deleteKeep')"
      :close-label="t('modals.close')"
      destructive
      @confirm="confirmDelete"
      @cancel="closeDialog"
    />

    <NoticeToast :notice="notice" @dismiss="dismiss" />
  </div>
</template>

<style scoped lang="scss">
.shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--color-background);
  color: var(--color-text);
  font-size: 14px;

  // Only the text: line numbers would stand alone at the edge of the window.
  &--focus :deep(.cm-gutters) {
    display: none !important;
  }

  &__body {
    display: flex;
    flex: 1;
    min-height: 0;
  }

  &__left {
    display: flex;
    flex: none;
    flex-direction: column;
    width: 268px;
    min-height: 0;
    border-right: 1px solid var(--color-border-strong);
    background: var(--color-surface);
  }

  &__no-folder {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    padding: 16px 14px;
  }

  &__main {
    position: relative;
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  &__document {
    position: relative;
    flex: 1;
    min-height: 0;
    padding: 16px;
  }

  &__diff {
    height: 100%;
    padding: 14px 16px 16px;
  }

  // The width that is easy to read, with the desk on both sides.
  &--focus &__document {
    width: 100%;
    max-width: 932px;
    margin: 0 auto;
  }

  &__no-file {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 24px;
    text-align: center;

    h2 {
      margin: 0;
      font-size: 20px;
    }
  }

  &__focus-exit {
    position: absolute;
    right: 18px;
    bottom: 18px;
  }

  // Nothing but the text: no window around it, and no pattern beside it.
  &--reading {
    .desk {
      background: var(--color-background);
    }

    .shell__document {
      padding: 0;
    }

    .mh-window {
      border: 0;
      border-radius: 0;
      box-shadow: none;

      :deep(> .gt-card__titlebar) {
        display: none;
      }
    }

    :deep(.markdown-preview) {
      padding: 56px 32px 96px;
    }

    :deep(.markdown-preview__article) {
      max-width: 680px;

      // Set on the text itself, as each of these has its own size in the preview.
      :is(p, li, blockquote, dd) {
        font-size: 18px;
        line-height: 1.75;
      }

      p {
        margin-bottom: 18px;
      }

      li > input[type="checkbox"],
      li > label > input[type="checkbox"] {
        translate: 0 3px;
      }
    }
  }

  &__reading-actions {
    position: absolute;
    right: 18px;
    bottom: 18px;
    display: flex;
    gap: 4px;

    .mh-button {
      background: var(--color-background);
      color: var(--color-text-secondary);
    }
  }

  &__focus-stats {
    position: absolute;
    bottom: 22px;
    left: 18px;
    color: var(--color-text-secondary);
    font-size: 12px;
  }
}

// The text comes first: the side panels give way when the window gets narrow.
@media (max-width: 1100px) {
  .shell__document-panel {
    display: none;
  }
}

@media (max-width: 820px) {
  .shell__left {
    display: none;
  }
}
</style>
