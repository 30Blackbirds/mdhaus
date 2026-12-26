export type Locale = "da" | "sv" | "nb" | "en" | "de" | "es";

export const SUPPORTED_LOCALES: Locale[] = ["da", "sv", "nb", "en", "de", "es"];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_STORAGE_KEY = "open-mdhaus-locale";

export interface InstructionSection {
  title: string;
  text: string;
}

export interface MessageSchema {
  languages: Record<Locale, string>;
  themes: {
    light: string;
    dark: string;
    auto: string;
  };
  layouts: {
    split: string;
    editor: string;
    preview: string;
  };
  toolbar: {
    openFolder: string;
    openFile: string;
    save: string;
    saveAs: string;
    print: string;
    exportHtml: string;
    layout: string;
    instructions: string;
    shortcuts: string;
    language: string;
    theme: string;
    increaseFontSize: string;
    decreaseFontSize: string;
    exportPdf: string;
    exportToc: string;
    readOnly: string;
    readOnlyOff: string;
    focus: string;
    focusOff: string;
    showDiff: string;
    spellcheck: string;
    spellcheckOff: string;
    suggestSyntax: string;
    suggestSyntaxOff: string;
    autoBackup: string;
    autoBackupOff: string;
    closeFolder: string;
  };
  files: {
    newFolder: string;
    search: string;
    empty: string;
    noMatch: string;
    noFolder: string;
    favourite: string;
    favourites: string;
    rename: string;
    delete: string;
    renameTitle: string;
    renameLabel: string;
    renameConfirm: string;
    createFolderTitle: string;
    createFolderLabel: string;
    createFolderConfirm: string;
    deleteConfirmTitle: string;
    deleteConfirmBody: string;
    deleteDirtyBody: string;
    recentFolders: string;
    recentFiles: string;
    tabs: string;
    closeTab: string;
    newFileTitle: string;
    newFileHint: string;
    newFileConfirm: string;
    templates: {
      blank: {
        label: string;
        description: string;
      };
      note: {
        label: string;
        description: string;
      };
      meeting: {
        label: string;
        description: string;
      };
      blog: {
        label: string;
        description: string;
      };
    };
    addFavourite: string;
    removeFavourite: string;
    copyRelativePath: string;
    copyFullPath: string;
    copyPathOf: string;
    copyPathHint: string;
    filteredBy: string;
    clearFilter: string;
    moreActions: string;
    renameHint: string;
    deleteKeep: string;
    deleteConfirm: string;
  };
  git: {
    openOnGitHub: string;
    lastAuthor: string;
    contributorsTitle: string;
    contributorsEmpty: string;
    commits: string;
    commit: string;
    commitTitle: string;
    commitFilesLabel: string;
    commitNoChanges: string;
    commitSelectAll: string;
    commitDeselectAll: string;
    commitNoFilesSelected: string;
    commitMessageLabel: string;
    commitMessagePlaceholder: string;
    commitMessageHint: string;
    commitConfirm: string;
    committing: string;
    committed: string;
    commitFailed: string;
    commitNoRepo: string;
    push: string;
    pull: string;
    pushing: string;
    pulling: string;
    pushed: string;
    pushFailed: string;
    pulled: string;
    pullFailed: string;
    syncNoRepo: string;
    changesTitle: string;
    showChanges: string;
    changedCount: string;
    allCommitted: string;
    noRepo: string;
    commitCount: string;
    commitConfirmOne: string;
    openGitHubShort: string;
  };
  tags: {
    show: string;
    loading: string;
    empty: string;
    title: string;
    hint: string;
  };
  preview: {
    empty: string;
    rendering: string;
  };
  syntax: {
    title: string;
    intro: string;
    toggleShow: string;
    toggleHide: string;
    headingExample: string;
    headingNote: string;
    emphasisExample: string;
    taskExample: string;
    taskNote: string;
    wikilinkExample: string;
    wikilinkNote: string;
    mermaidNote: string;
    mathNote: string;
    frontMatterNote: string;
    fullGuide: string;
  };
  backlinks: {
    loading: string;
    empty: string;
    title: string;
  };
  diff: {
    compareMode: string;
    compareDisk: string;
    compareHead: string;
    noChangesDisk: string;
    noChangesHead: string;
    loadingHead: string;
    noHeadVersion: string;
    title: string;
  };
  frontMatter: {
    titleLabel: string;
    dateLabel: string;
    authorLabel: string;
    tagsLabel: string;
    tagsHint: string;
    emptyHint: string;
    insert: string;
    note: string;
  };
  splitPane: {
    resize: string;
  };
  modals: {
    close: string;
    shortcutsTitle: string;
    instructionsTitle: string;
    showShortcuts: string;
    cancel: string;
  };
  unsavedChanges: {
    title: string;
    body: string;
    save: string;
    discard: string;
    cancel: string;
  };
  externalChange: {
    title: string;
    body: string;
    keep: string;
    reload: string;
    showDiff: string;
  };
  commands: {
    groups: {
      file: string;
      ai: string;
      view: string;
      document: string;
      folder: string;
      git: string;
      export: string;
      settings: string;
      help: string;
      goToFile: string;
    };
    palette: {
      title: string;
      inputLabel: string;
      placeholder: string;
      empty: string;
      moveHint: string;
      selectHint: string;
      closeHint: string;
    };
    keyNames: {
      up: string;
      down: string;
    };
    nextFile: string;
    previousFile: string;
    find: string;
    closePanel: string;
    showLeftPanel: string;
    hideLeftPanel: string;
    showDocumentPanel: string;
    hideDocumentPanel: string;
    showFiles: string;
    showOutline: string;
    showBacklinks: string;
    showMetadata: string;
  };
  instructions: {
    paletteTitle: string;
    paletteText: string;
    leftTitle: string;
    leftText: string;
    rightTitle: string;
    rightText: string;
    diskTitle: string;
    diskText: string;
  };
  stats: {
    wordsZero: string;
    words: string;
    reading: string;
  };
  status: {
    ready: string;
    scanning: string;
    openedFolder: string;
    folderScanFailed: string;
    watchFailed: string;
    treeRefreshFailed: string;
    chooseFolderFirst: string;
    creatingFile: string;
    createdFile: string;
    createFileFailed: string;
    creatingFolder: string;
    createdFolder: string;
    createFolderFailed: string;
    folderExists: string;
    wikilinkNotFound: string;
    opening: string;
    openedFile: string;
    openFailed: string;
    saving: string;
    savedFile: string;
    saveFailed: string;
    backupFailed: string;
    printing: string;
    printEmpty: string;
    printed: string;
    printFailed: string;
    exportingHtml: string;
    exportHtmlEmpty: string;
    exportedHtml: string;
    exportHtmlFailed: string;
    noFilesInWorkspace: string;
    reloadedFromDisk: string;
    keptUnsaved: string;
    renamedFile: string;
    renameFailed: string;
    deletedFile: string;
    deleteFailed: string;
    invalidFileName: string;
    fileExists: string;
    insertedImage: string;
    imageDropFailed: string;
    exportTocEmpty: string;
    exportedToc: string;
    exportTocFailed: string;
    unsavedStayOpen: string;
    autoBackupOn: string;
  };
  panels: {
    left: string;
    files: string;
    search: string;
    git: string;
    tags: string;
    document: string;
    outline: string;
    links: string;
    metadata: string;
    syntax: string;
    noFolderTitle: string;
    noFolderText: string;
  };
  saveState: {
    legend: string;
    unsaved: string;
    saved: string;
    uncommitted: string;
    committed: string;
  };
  topBar: {
    folderMenu: string;
    documentMenu: string;
    exportMenu: string;
    search: string;
    view: string;
    split: string;
    editor: string;
    preview: string;
    hideEditor: string;
    hidePreview: string;
    export: string;
  };
  search: {
    title: string;
    label: string;
    tooShort: string;
    searching: string;
    none: string;
    oneFile: string;
    files: string;
  };
  outline: {
    empty: string;
  };
  ai: {
    send: string;
    copyReference: string;
    copyReferenceHint: string;
    open: string;
    choose: string;
    selection: string;
    line: string;
    lines: string;
  };
  readMode: {
    title: string;
    text: string;
    edit: string;
  };
  focusMode: {
    exit: string;
  };
  noDocument: {
    title: string;
    text: string;
  };
  start: {
    title: string;
    heading: string;
    text: string;
    gettingStarted: string;
    hide: string;
    stepFolder: string;
    stepWrite: string;
    stepPalette: string;
  };
  settings: {
    title: string;
    open: string;
    appearance: string;
    fontSize: string;
    smaller: string;
    larger: string;
    languageLabel: string;
    aiTitle: string;
    aiNew: string;
    aiSendTo: string;
    aiOther: string;
    aiOtherHint: string;
    aiChooseApp: string;
    aiOnSend: string;
    aiOpenApp: string;
    aiExample: string;
    aiExampleNote: string;
    writing: string;
    spellcheck: string;
    suggestSyntax: string;
    autoBackup: string;
    autoBackupHint: string;
  };
  github: {
    title: string;
    connect: string;
    connectHint: string;
    connectTitle: string;
    loadingCode: string;
    codeLead: string;
    codeSpoken: string;
    waitingLead: string;
    waiting: string;
    rightsTitle: string;
    rightFiles: string;
    rightCreate: string;
    rightSettings: string;
    keychain: string;
    copyAndOpen: string;
    openAgain: string;
    newCode: string;
    expiredTitle: string;
    expiredText: string;
    deniedTitle: string;
    deniedText: string;
    failedTitle: string;
    connected: string;
    connectedAs: string;
    disconnect: string;
    disconnectHint: string;
    disconnectFailed: string;
    accessLoading: string;
    accessNone: string;
    accessOne: string;
    accessMany: string;
    accessGone: string;
    refreshFailed: string;
    chooseRepositories: string;
    new: {
      title: string;
      open: string;
      openHint: string;
      owner: string;
      ownerYou: string;
      name: string;
      nameMissing: string;
      nameTaken: string;
      visibility: string;
      private: string;
      public: string;
      privateHint: string;
      publicHint: string;
      startWith: string;
      files: string;
      savedIn: string;
      chooseFolder: string;
      folderTaken: string;
      organizationHint: string;
      accessTitle: string;
      accessText: string;
      giveAccess: string;
      create: string;
      failed: string;
      commitMessage: string;
      created: string;
      createdNotSent: string;
      steps: {
        creating: string;
        filling: string;
        sending: string;
      };
      templates: {
        simple: { label: string; description: string; };
        full: { label: string; description: string; };
        empty: { label: string; description: string; };
      };
    };
  };
  suggestions: {
    syntax: string;
    notes: string;
    languages: string;
    tags: string;
    noLanguage: string;
    help: string;
    heading1: string;
    heading2: string;
    heading3: string;
    bulletList: string;
    numberedList: string;
    task: string;
    quote: string;
    inlineCode: string;
    codeBlock: string;
    mermaid: string;
    table: string;
    formula: string;
    divider: string;
    link: string;
    bold: string;
  };
  pdf: {
    title: string;
    body: string;
    open: string;
  };
  notices: {
    close: string;
    retry: string;
    pushNow: string;
    copied: string;
    copiedReference: string;
    copyFailed: string;
    openedInApp: string;
    openedTerminal: string;
    openAppFailed: string;
    aiApp: string;
  };
}
