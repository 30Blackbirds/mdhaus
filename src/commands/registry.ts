import type { Ref } from "vue";
import type { ThemeMode } from "@grundtone/core";
import { SUPPORTED_LOCALES, type Locale } from "../i18n/types";
import { PANE_LAYOUTS, type PaneLayout } from "../types/layout";
import { THEME_MODES } from "../types/theme";
import type { Command } from "./types";

type State<T> = Readonly<Ref<T>>;

/** What the commands act on. AppShell supplies the real thing, tests a stub. */
export interface CommandContext {
  hasFile: State<boolean>;
  hasWorkspace: State<boolean>;
  hasGitRepo: State<boolean>;
  canCommit: State<boolean>;
  gitIdle: State<boolean>;
  canIncreaseFontSize: State<boolean>;
  canDecreaseFontSize: State<boolean>;
  focusMode: State<boolean>;
  readOnly: State<boolean>;
  backlinksOpen: State<boolean>;

  paneLayout: Ref<PaneLayout>;
  filesSidebarOpen: Ref<boolean>;
  frontMatterOpen: Ref<boolean>;
  syntaxOpen: Ref<boolean>;
  tagsOpen: Ref<boolean>;
  spellcheck: Ref<boolean>;
  autoBackup: Ref<boolean>;
  gitDetailsOpen: Ref<boolean>;
  instructionsOpen: Ref<boolean>;
  shortcutsOpen: Ref<boolean>;
  paletteOpen: Ref<boolean>;

  newFile: () => unknown;
  openFile: () => unknown;
  save: () => unknown;
  saveAs: () => unknown;
  openNextFile: () => unknown;
  openPreviousFile: () => unknown;
  openFolder: () => unknown;
  newFolder: () => unknown;
  find: () => unknown;
  toggleReadOnly: () => unknown;
  toggleFocusMode: () => unknown;
  toggleBacklinks: () => unknown;
  showDiff: () => unknown;
  commit: () => unknown;
  push: () => unknown;
  pull: () => unknown;
  print: () => unknown;
  exportHtml: () => unknown;
  exportPdf: () => unknown;
  exportToc: () => unknown;
  increaseFontSize: () => unknown;
  decreaseFontSize: () => unknown;
  setTheme: (mode: ThemeMode) => unknown;
  setLocale: (locale: Locale) => unknown;
  /** Closes the topmost overlay; false when nothing was open. */
  closeOverlay: () => boolean;
}

function flip(state: Ref<boolean>) {
  return () => {
    state.value = !state.value;
  };
}

function open(state: Ref<boolean>) {
  return () => {
    state.value = true;
  };
}

/** The one list of commands. Shortcuts, the shortcuts dialog, the menus and the palette read it. */
export function createCommands(ctx: CommandContext): Command[] {
  const outsideFocusMode = () => !ctx.focusMode.value;

  return [
    { id: "file.new", group: "file", labelKey: "files.newFileTitle", enabled: () => ctx.hasWorkspace.value, run: ctx.newFile },
    { id: "file.open", group: "file", labelKey: "toolbar.openFile", shortcuts: ["mod+o"], run: ctx.openFile },
    { id: "file.save", group: "file", labelKey: "toolbar.save", shortcuts: ["mod+s"], run: ctx.save },
    { id: "file.saveAs", group: "file", labelKey: "toolbar.saveAs", shortcuts: ["shift+mod+s"], run: ctx.saveAs },
    { id: "file.next", group: "file", labelKey: "commands.nextFile", shortcuts: ["alt+mod+down"], run: ctx.openNextFile },
    { id: "file.previous", group: "file", labelKey: "commands.previousFile", shortcuts: ["alt+mod+up"], run: ctx.openPreviousFile },

    ...PANE_LAYOUTS.map(
      (layout): Command => ({
        id: `view.layout.${layout}`,
        group: "view",
        labelKey: `layouts.${layout}`,
        labelPrefixKey: "toolbar.layout",
        run: () => {
          ctx.paneLayout.value = layout;
        },
      }),
    ),
    {
      id: "view.readOnly",
      group: "view",
      labelKey: "toolbar.readOnly",
      toggle: { isOn: () => ctx.readOnly.value, onLabelKey: "toolbar.readOnlyOff" },
      run: ctx.toggleReadOnly,
    },
    {
      id: "view.focus",
      group: "view",
      labelKey: "toolbar.focus",
      toggle: { isOn: () => ctx.focusMode.value, onLabelKey: "toolbar.focusOff" },
      shortcuts: ["shift+mod+enter"],
      run: ctx.toggleFocusMode,
    },
    {
      id: "view.syntax",
      group: "view",
      labelKey: "syntax.toggleShow",
      toggle: { isOn: () => ctx.syntaxOpen.value, onLabelKey: "syntax.toggleHide" },
      shortcuts: ["mod+\\"],
      enabled: outsideFocusMode,
      run: flip(ctx.syntaxOpen),
    },
    { id: "view.closePanel", group: "view", labelKey: "commands.closePanel", shortcuts: ["esc"], palette: false, run: ctx.closeOverlay },

    { id: "document.find", group: "document", labelKey: "commands.find", shortcuts: ["mod+f"], run: ctx.find },
    {
      id: "document.metadata",
      group: "document",
      labelKey: "frontMatter.toggleShow",
      toggle: { isOn: () => ctx.frontMatterOpen.value, onLabelKey: "frontMatter.toggleHide" },
      run: flip(ctx.frontMatterOpen),
    },
    {
      id: "document.backlinks",
      group: "document",
      labelKey: "backlinks.show",
      toggle: { isOn: () => ctx.backlinksOpen.value, onLabelKey: "backlinks.hide" },
      enabled: outsideFocusMode,
      run: ctx.toggleBacklinks,
    },
    { id: "document.diff", group: "document", labelKey: "toolbar.showDiff", enabled: () => ctx.hasFile.value, run: ctx.showDiff },

    { id: "folder.open", group: "folder", labelKey: "toolbar.openFolder", shortcuts: ["shift+mod+o"], run: ctx.openFolder },
    { id: "folder.new", group: "folder", labelKey: "files.newFolder", enabled: () => ctx.hasWorkspace.value, run: ctx.newFolder },
    {
      id: "folder.sidebar",
      group: "folder",
      labelKey: "files.expandSidebar",
      toggle: { isOn: () => ctx.filesSidebarOpen.value, onLabelKey: "files.collapseSidebar" },
      enabled: outsideFocusMode,
      run: flip(ctx.filesSidebarOpen),
    },
    {
      id: "folder.tags",
      group: "folder",
      labelKey: "tags.show",
      toggle: { isOn: () => ctx.tagsOpen.value, onLabelKey: "tags.hide" },
      enabled: outsideFocusMode,
      run: flip(ctx.tagsOpen),
    },

    { id: "git.commit", group: "git", labelKey: "git.commit", when: () => ctx.hasGitRepo.value, enabled: () => ctx.canCommit.value, run: ctx.commit },
    { id: "git.push", group: "git", labelKey: "git.push", when: () => ctx.hasGitRepo.value, enabled: () => ctx.gitIdle.value, run: ctx.push },
    { id: "git.pull", group: "git", labelKey: "git.pull", when: () => ctx.hasGitRepo.value, enabled: () => ctx.gitIdle.value, run: ctx.pull },
    { id: "git.details", group: "git", labelKey: "git.detailsTitle", when: () => ctx.hasGitRepo.value, run: open(ctx.gitDetailsOpen) },

    { id: "export.print", group: "export", labelKey: "toolbar.print", shortcuts: ["mod+p"], run: ctx.print },
    { id: "export.html", group: "export", labelKey: "toolbar.exportHtml", run: ctx.exportHtml },
    { id: "export.pdf", group: "export", labelKey: "toolbar.exportPdf", run: ctx.exportPdf },
    { id: "export.toc", group: "export", labelKey: "toolbar.exportToc", run: ctx.exportToc },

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
    { id: "settings.fontSize.increase", group: "settings", labelKey: "toolbar.increaseFontSize", enabled: () => ctx.canIncreaseFontSize.value, run: ctx.increaseFontSize },
    { id: "settings.fontSize.decrease", group: "settings", labelKey: "toolbar.decreaseFontSize", enabled: () => ctx.canDecreaseFontSize.value, run: ctx.decreaseFontSize },
    {
      id: "settings.spellcheck",
      group: "settings",
      labelKey: "toolbar.spellcheck",
      toggle: { isOn: () => ctx.spellcheck.value, onLabelKey: "toolbar.spellcheckOff" },
      run: flip(ctx.spellcheck),
    },
    {
      id: "settings.autoBackup",
      group: "settings",
      labelKey: "toolbar.autoBackup",
      toggle: { isOn: () => ctx.autoBackup.value, onLabelKey: "toolbar.autoBackupOff" },
      run: flip(ctx.autoBackup),
    },

    { id: "help.palette", group: "help", labelKey: "commands.palette.title", shortcuts: ["mod+k"], palette: false, run: flip(ctx.paletteOpen) },
    { id: "help.guide", group: "help", labelKey: "toolbar.instructions", run: open(ctx.instructionsOpen) },
    {
      id: "help.shortcuts",
      group: "help",
      labelKey: "toolbar.shortcuts",
      // "/" and "?" sit on different keys, with or without shift, depending on the keyboard layout.
      shortcuts: ["mod+/", "shift+mod+/", "shift+mod+?", "shift+?"],
      run: open(ctx.shortcutsOpen),
    },
  ];
}

/** Commands in the toolbar's "more" menu, in order. */
export const MORE_MENU_COMMANDS = [
  "file.saveAs",
  "git.commit",
  "export.print",
  "export.html",
  "export.pdf",
  "export.toc",
  "view.readOnly",
  "view.focus",
  "document.diff",
  "document.backlinks",
  "folder.tags",
  "settings.spellcheck",
  "settings.autoBackup",
  "help.guide",
  "help.shortcuts",
];

/** Events from the native menu (src-tauri/src/lib.rs) and the command each one runs. */
export const NATIVE_MENU_COMMANDS: Record<string, string> = {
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
};
