# Changelog

## Unreleased

### Changed

- Newer versions of Mermaid (diagrams), KaTeX (formulas), the text editor and Tauri.

## 0.1.2

### Added

- Command palette (⌘K) that finds every function and file.
- mdHaus asks before it closes or quits with unsaved changes. You can save everything, close without
  saving, or go back.

### Changed

- Automatic backup keeps several copies of each file instead of one: the newest 20, and the first of
  each day for the 30 latest days. Git ignores the backup folder, and the file tree does not show it.
- A failed backup is reported. The file is still saved.

### Fixed

- Undo no longer goes past the text a file was opened with. Before, it could bring in the text of
  another open file.
- Files are no longer marked as unsaved when they are opened.
- A crash or a full disk during a save no longer leaves half a file.
- A commit stops when one of its files could not be saved.
- The first changed file in a Git folder is shown and can be committed, and so can files with spaces
  or letters such as æ, ø and å in the name.
- The preview handles links and embedded HTML more strictly.
