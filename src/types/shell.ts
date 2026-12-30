export const LEFT_PANELS = ["files", "search", "git", "tags"] as const;
export type LeftPanel = (typeof LEFT_PANELS)[number];

export const DOCUMENT_TABS = ["outline", "links", "metadata", "syntax"] as const;
export type DocumentTab = (typeof DOCUMENT_TABS)[number];

export type DialogId =
  | "chooseAi"
  | "commit"
  | "delete"
  | "diff"
  | "githubConnect"
  | "guide"
  | "news"
  | "newDocs"
  | "openFromGithub"
  | "newFile"
  | "newFolder"
  | "pdf"
  | "publishFolder"
  | "rename"
  | "settings"
  | "shortcuts"
  | "syntaxGuide";
