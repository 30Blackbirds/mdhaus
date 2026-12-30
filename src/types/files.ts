export interface FileTreeNode {
  name: string;
  path: string;
  kind: "dir" | "file";
  children: FileTreeNode[];
  /** When a file was changed on disk, in milliseconds since 1970. */
  modified?: number;
  /** A folder that starts closed. */
  closed?: boolean;
  /** A page in a sidebar without a file. */
  missing?: boolean;
}

export interface MarkdownDocument {
  path: string;
  content: string;
  /** Why the backup before a save failed. The save itself went well. */
  backupError?: string;
}
