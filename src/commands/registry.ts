import type { Ref } from "vue";
import type { ThemeMode } from "@grundtone/core";
import { SUPPORTED_LOCALES, type Locale } from "../i18n/types";
import { PANE_LAYOUTS, type PaneLayout } from "../types/layout";
import type { DialogId, DocumentTab, LeftPanel } from "../types/shell";
import { THEME_MODES } from "../types/theme";
import type { Command } from "./types";

type State<T> = Readonly<Ref<T>>;

/** What the commands act on. AppShell supplies the real thing, tests a stub. */
export interface CommandContext {
  hasFile: State<boolean>;
  hasWorkspace: State<boolean>;
  hasGitRepo: State<boolean>;
  hasGitHub: State<boolean>;
  /** The folder is only on this Mac. */
  canPublish: State<boolean>;
  hasChanges: State<boolean>;
  gitIdle: State<boolean>;
  isFavourite: State<boolean>;
  canIncreaseFontSize: State<boolean>;
  canDecreaseFontSize: State<boolean>;
  focusMode: State<boolean>;
  readOnly: State<boolean>;
  leftPanelOpen: State<boolean>;
  documentPanelOpen: State<boolean>;
  syntaxOpen: State<boolean>;
  aiAppName: State<string>;
  /** False for a chat in the browser: there is no program to open. */
  aiCanOpen: State<boolean>;

  spellcheck: Ref<boolean>;
  suggestSyntax: Ref<boolean>;
  autoBackup: Ref<boolean>;
  readingAid: Ref<boolean>;
  paletteOpen: Ref<boolean>;

  openFile: () => unknown;
  save: () => unknown;
  saveAs: () => unknown;
  openNextFile: () => unknown;
  openPreviousFile: () => unknown;
  toggleFavourite: () => unknown;
  copyRelativePath: () => unknown;
  copyFullPath: () => unknown;
  sendToAi: () => unknown;
  copyAiReference: () => unknown;
  copyAiText: () => unknown;
  openInAiApp: () => unknown;
  openFolder: () => unknown;
  closeFolder: () => unknown;
  newDocsRepository: () => unknown;
  openExample: () => unknown;
  openFromGithub: () => unknown;
  find: () => unknown;
  setLayout: (layout: PaneLayout) => unknown;
  toggleReadOnly: () => unknown;
  toggleFocusMode: () => unknown;
  toggleLeftPanel: () => unknown;
  showLeftPanel: (panel: LeftPanel) => unknown;
  toggleDocumentPanel: () => unknown;
  showDocumentTab: (tab: DocumentTab) => unknown;
  toggleSyntax: () => unknown;
  openDialog: (dialog: DialogId) => unknown;
  showDiff: () => unknown;
  commit: () => unknown;
  push: () => unknown;
  pull: () => unknown;
  openGitHub: () => unknown;
  publishFolder: () => unknown;
  print: () => unknown;
  exportHtml: () => unknown;
  exportToc: () => unknown;
  increaseFontSize: () => unknown;
  decreaseFontSize: () => unknown;
  setTheme: (mode: ThemeMode) => unknown;
  setLocale: (locale: Locale) => unknown;
  /** Closes the topmost overlay; false when nothing was open. */
  closeOverlay: () => boolean;
}

const LAYOUT_SHORTCUTS: Record<PaneLayout, string> = {
  split: "mod+1",
  editor: "mod+2",
  preview: "mod+3",
};

function flip(state: Ref<boolean>) {
  return () => {
    state.value = !state.value;
  };
}

/** The one list of commands. Shortcuts, the shortcuts dialog, the menus and the palette read it. */
export function createCommands(ctx: CommandContext): Command[] {
  const hasFile = () => ctx.hasFile.value;
  const hasWorkspace = () => ctx.hasWorkspace.value;
  const hasGitRepo = () => ctx.hasGitRepo.value;
  const outsideFocusMode = () => !ctx.focusMode.value;
  const documentPanelAvailable = () => hasFile() && outsideFocusMode();
  const aiApp = () => ({ app: ctx.aiAppName.value });

  return [
    {
      id: "file.new",
      group: "file",
      labelKey: "files.newFileTitle",
      icon: "file-plus",
      shortcuts: ["mod+n"],
      enabled: hasWorkspace,
      run: () => ctx.openDialog("newFile"),
    },
    {
      id: "file.open",
      group: "file",
      labelKey: "toolbar.openFile",
      icon: "file",
      shortcuts: ["mod+o"],
      run: ctx.openFile,
    },
    {
      id: "file.save",
      group: "file",
      labelKey: "toolbar.save",
      icon: "save",
      shortcuts: ["mod+s"],
      enabled: hasFile,
      run: ctx.save,
    },
    {
      id: "file.saveAs",
      group: "file",
      labelKey: "toolbar.saveAs",
      icon: "save",
      shortcuts: ["shift+mod+s"],
      enabled: hasFile,
      run: ctx.saveAs,
    },
    {
      id: "file.rename",
      group: "file",
      labelKey: "files.rename",
      icon: "pencil",
      enabled: hasFile,
      run: () => ctx.openDialog("rename"),
    },
    {
      id: "file.favourite",
      group: "file",
      labelKey: "files.addFavourite",
      icon: "star",
      toggle: { isOn: () => ctx.isFavourite.value, onLabelKey: "files.removeFavourite" },
      enabled: hasFile,
      run: ctx.toggleFavourite,
    },
    {
      id: "file.copyPath",
      group: "file",
      labelKey: "files.copyRelativePath",
      icon: "copy",
      shortcuts: ["shift+alt+mod+c"],
      enabled: hasFile,
      run: ctx.copyRelativePath,
    },
    {
      id: "file.copyFullPath",
      group: "file",
      labelKey: "files.copyFullPath",
      icon: "copy",
      enabled: hasFile,
      run: ctx.copyFullPath,
    },
    {
      id: "file.next",
      group: "file",
      labelKey: "commands.nextFile",
      shortcuts: ["alt+mod+down"],
      run: ctx.openNextFile,
    },
    {
      id: "file.previous",
      group: "file",
      labelKey: "commands.previousFile",
      shortcuts: ["alt+mod+up"],
      run: ctx.openPreviousFile,
    },
    {
      id: "file.delete",
      group: "file",
      labelKey: "files.delete",
      icon: "trash",
      enabled: hasFile,
      run: () => ctx.openDialog("delete"),
    },

    {
      id: "ai.send",
      group: "ai",
      labelKey: "ai.send",
      labelParams: aiApp,
      icon: "send",
      shortcuts: ["shift+mod+l"],
      enabled: hasFile,
      run: ctx.sendToAi,
    },
    {
      id: "ai.copy",
      group: "ai",
      labelKey: "ai.copyReference",
      icon: "copy",
      enabled: hasFile,
      run: ctx.copyAiReference,
    },
    {
      id: "ai.copyText",
      group: "ai",
      labelKey: "ai.copyText",
      icon: "copy",
      enabled: hasFile,
      run: ctx.copyAiText,
    },
    {
      id: "ai.open",
      group: "ai",
      labelKey: "ai.open",
      labelParams: aiApp,
      icon: "external-link",
      enabled: () => hasFile() && ctx.aiCanOpen.value,
      run: ctx.openInAiApp,
    },
    {
      id: "ai.settings",
      group: "ai",
      labelKey: "ai.choose",
      icon: "settings",
      run: () => ctx.openDialog("settings"),
    },

    ...PANE_LAYOUTS.map(
      (layout): Command => ({
        id: `view.layout.${layout}`,
        group: "view",
        labelKey: `layouts.${layout}`,
        labelPrefixKey: "toolbar.layout",
        shortcuts: [LAYOUT_SHORTCUTS[layout]],
        enabled: hasFile,
        run: () => ctx.setLayout(layout),
      }),
    ),
    {
      id: "view.readOnly",
      group: "view",
      labelKey: "toolbar.readOnly",
      toggle: { isOn: () => ctx.readOnly.value, onLabelKey: "toolbar.readOnlyOff" },
      icon: "eye",
      shortcuts: ["shift+mod+r"],
      enabled: hasFile,
      run: ctx.toggleReadOnly,
    },
    {
      id: "view.readingAid",
      group: "view",
      labelKey: "readMode.aid",
      toggle: { isOn: () => ctx.readingAid.value, onLabelKey: "readMode.aidOff" },
      enabled: () => ctx.readOnly.value,
      run: flip(ctx.readingAid),
    },
    {
      id: "view.focus",
      group: "view",
      labelKey: "toolbar.focus",
      toggle: { isOn: () => ctx.focusMode.value, onLabelKey: "toolbar.focusOff" },
      icon: "maximize",
      shortcuts: ["shift+mod+enter"],
      enabled: hasFile,
      run: ctx.toggleFocusMode,
    },
    {
      id: "view.leftPanel",
      group: "view",
      labelKey: "commands.showLeftPanel",
      toggle: { isOn: () => ctx.leftPanelOpen.value, onLabelKey: "commands.hideLeftPanel" },
      shortcuts: ["mod+b"],
      enabled: outsideFocusMode,
      run: ctx.toggleLeftPanel,
    },
    {
      id: "view.documentPanel",
      group: "view",
      labelKey: "commands.showDocumentPanel",
      toggle: { isOn: () => ctx.documentPanelOpen.value, onLabelKey: "commands.hideDocumentPanel" },
      shortcuts: ["alt+mod+b"],
      enabled: documentPanelAvailable,
      run: ctx.toggleDocumentPanel,
    },
    {
      id: "view.syntax",
      group: "view",
      labelKey: "syntax.toggleShow",
      toggle: { isOn: () => ctx.syntaxOpen.value, onLabelKey: "syntax.toggleHide" },
      shortcuts: ["mod+\\"],
      enabled: documentPanelAvailable,
      run: ctx.toggleSyntax,
    },
    {
      id: "view.closePanel",
      group: "view",
      labelKey: "commands.closePanel",
      shortcuts: ["esc"],
      palette: false,
      run: ctx.closeOverlay,
    },

    {
      id: "document.find",
      group: "document",
      labelKey: "commands.find",
      icon: "search",
      shortcuts: ["mod+f"],
      enabled: hasFile,
      run: ctx.find,
    },
    {
      id: "document.searchAll",
      group: "document",
      labelKey: "search.title",
      icon: "search",
      shortcuts: ["shift+mod+f"],
      enabled: hasWorkspace,
      run: () => ctx.showLeftPanel("search"),
    },
    {
      id: "document.outline",
      group: "document",
      labelKey: "commands.showOutline",
      icon: "list",
      enabled: documentPanelAvailable,
      run: () => ctx.showDocumentTab("outline"),
    },
    {
      id: "document.backlinks",
      group: "document",
      labelKey: "commands.showBacklinks",
      icon: "link",
      enabled: documentPanelAvailable,
      run: () => ctx.showDocumentTab("links"),
    },
    {
      id: "document.metadata",
      group: "document",
      labelKey: "commands.showMetadata",
      icon: "info-circle",
      enabled: documentPanelAvailable,
      run: () => ctx.showDocumentTab("metadata"),
    },
    {
      id: "document.diff",
      group: "document",
      labelKey: "toolbar.showDiff",
      icon: "git-compare",
      shortcuts: ["alt+mod+d"],
      enabled: hasFile,
      run: ctx.showDiff,
    },

    {
      id: "folder.open",
      group: "folder",
      labelKey: "toolbar.openFolder",
      icon: "folder",
      shortcuts: ["shift+mod+o"],
      run: ctx.openFolder,
    },
    {
      id: "folder.new",
      group: "folder",
      labelKey: "files.newFolder",
      icon: "folder-plus",
      enabled: hasWorkspace,
      run: () => ctx.openDialog("newFolder"),
    },
    {
      id: "folder.newDocs",
      group: "folder",
      labelKey: "github.new.open",
      icon: "folder-plus",
      run: ctx.newDocsRepository,
    },
    {
      id: "folder.openFromGithub",
      group: "folder",
      labelKey: "github.open.open",
      icon: "download",
      run: ctx.openFromGithub,
    },
    {
      id: "folder.files",
      group: "folder",
      labelKey: "commands.showFiles",
      icon: "folder",
      enabled: outsideFocusMode,
      run: () => ctx.showLeftPanel("files"),
    },
    {
      id: "folder.tags",
      group: "folder",
      labelKey: "tags.show",
      icon: "tag",
      enabled: () => hasWorkspace() && outsideFocusMode(),
      run: () => ctx.showLeftPanel("tags"),
    },
    {
      id: "folder.close",
      group: "folder",
      labelKey: "toolbar.closeFolder",
      icon: "close",
      enabled: hasWorkspace,
      run: ctx.closeFolder,
    },

    {
      id: "git.changes",
      group: "git",
      labelKey: "git.showChanges",
      when: hasGitRepo,
      enabled: outsideFocusMode,
      run: () => ctx.showLeftPanel("git"),
    },
    {
      id: "git.commit",
      group: "git",
      labelKey: "git.commit",
      shortcuts: ["alt+mod+c"],
      when: hasGitRepo,
      enabled: () => ctx.hasChanges.value,
      run: ctx.commit,
    },
    {
      id: "git.push",
      group: "git",
      labelKey: "git.push",
      when: hasGitRepo,
      enabled: () => ctx.gitIdle.value,
      run: ctx.push,
    },
    {
      id: "git.pull",
      group: "git",
      labelKey: "git.pull",
      when: hasGitRepo,
      enabled: () => ctx.gitIdle.value,
      run: ctx.pull,
    },
    {
      id: "git.publish",
      group: "git",
      labelKey: "github.publish.open",
      when: () => ctx.canPublish.value,
      run: ctx.publishFolder,
    },
    {
      id: "git.github",
      group: "git",
      labelKey: "git.openOnGitHub",
      icon: "external-link",
      when: () => hasGitRepo() && ctx.hasGitHub.value,
      run: ctx.openGitHub,
    },

    {
      id: "export.print",
      group: "export",
      labelKey: "toolbar.print",
      icon: "file-text",
      shortcuts: ["mod+p"],
      enabled: hasFile,
      run: ctx.print,
    },
    {
      id: "export.pdf",
      group: "export",
      labelKey: "toolbar.exportPdf",
      icon: "download",
      enabled: hasFile,
      run: () => ctx.openDialog("pdf"),
    },
    {
      id: "export.html",
      group: "export",
      labelKey: "toolbar.exportHtml",
      icon: "globe",
      enabled: hasFile,
      run: ctx.exportHtml,
    },
    {
      id: "export.toc",
      group: "export",
      labelKey: "toolbar.exportToc",
      icon: "list",
      enabled: hasFile,
      run: ctx.exportToc,
    },

    {
      id: "settings.open",
      group: "settings",
      labelKey: "settings.open",
      icon: "settings",
      shortcuts: ["mod+,"],
      run: () => ctx.openDialog("settings"),
    },
    ...THEME_MODES.map(
      (mode): Command => ({
        id: `settings.theme.${mode}`,
        group: "settings",
        labelKey: `themes.${mode}`,
        labelPrefixKey: "toolbar.theme",
        run: () => ctx.setTheme(mode),
      }),
    ),
    ...SUPPORTED_LOCALES.map(
      (locale): Command => ({
        id: `settings.language.${locale}`,
        group: "settings",
        labelKey: `languages.${locale}`,
        labelPrefixKey: "toolbar.language",
        run: () => ctx.setLocale(locale),
      }),
    ),
    {
      id: "settings.fontSize.increase",
      group: "settings",
      labelKey: "toolbar.increaseFontSize",
      shortcuts: ["mod++"],
      enabled: () => ctx.canIncreaseFontSize.value,
      run: ctx.increaseFontSize,
    },
    {
      id: "settings.fontSize.decrease",
      group: "settings",
      labelKey: "toolbar.decreaseFontSize",
      shortcuts: ["mod+-"],
      enabled: () => ctx.canDecreaseFontSize.value,
      run: ctx.decreaseFontSize,
    },
    {
      id: "settings.spellcheck",
      group: "settings",
      labelKey: "toolbar.spellcheck",
      toggle: { isOn: () => ctx.spellcheck.value, onLabelKey: "toolbar.spellcheckOff" },
      run: flip(ctx.spellcheck),
    },
    {
      id: "settings.suggestSyntax",
      group: "settings",
      labelKey: "toolbar.suggestSyntax",
      toggle: { isOn: () => ctx.suggestSyntax.value, onLabelKey: "toolbar.suggestSyntaxOff" },
      run: flip(ctx.suggestSyntax),
    },
    {
      id: "settings.autoBackup",
      group: "settings",
      labelKey: "toolbar.autoBackup",
      toggle: { isOn: () => ctx.autoBackup.value, onLabelKey: "toolbar.autoBackupOff" },
      run: flip(ctx.autoBackup),
    },

    {
      id: "help.palette",
      group: "help",
      labelKey: "commands.palette.title",
      shortcuts: ["mod+k"],
      palette: false,
      run: flip(ctx.paletteOpen),
    },
    {
      id: "help.guide",
      group: "help",
      labelKey: "toolbar.instructions",
      icon: "help-circle",
      run: () => ctx.openDialog("guide"),
    },
    {
      id: "help.news",
      group: "help",
      labelKey: "toolbar.news",
      icon: "history",
      run: () => ctx.openDialog("news"),
    },
    {
      id: "help.example",
      group: "help",
      labelKey: "start.example",
      icon: "book-open",
      run: ctx.openExample,
    },
    {
      id: "help.shortcuts",
      group: "help",
      labelKey: "toolbar.shortcuts",
      icon: "keyboard",
      // "/" and "?" sit on different keys, with or without shift, depending on the keyboard layout.
      shortcuts: ["mod+/", "shift+mod+/", "shift+mod+?", "shift+?"],
      run: () => ctx.openDialog("shortcuts"),
    },
  ];
}

/** Events from the native menu (src-tauri/src/lib.rs) and the command each one runs. */
export const NATIVE_MENU_COMMANDS: Record<string, string> = {
  "menu-new-file": "file.new",
  "menu-settings": "settings.open",
  "menu-open": "file.open",
  "menu-open-folder": "folder.open",
  "menu-next-file": "file.next",
  "menu-prev-file": "file.previous",
  "menu-save": "file.save",
  "menu-save-as": "file.saveAs",
  "menu-print": "export.print",
  "menu-export-html": "export.html",
  "menu-export-pdf": "export.pdf",
  "menu-export-toc": "export.toc",
  "menu-toggle-syntax": "view.syntax",
  "menu-instructions": "help.guide",
  "menu-news": "help.news",
};
