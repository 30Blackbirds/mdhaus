# Changelog

## Unreleased

### Added

- A reading aid in reading mode: everything but the paragraph you are reading is dimmed. It follows when you
  scroll, and the up and down arrows move one paragraph at a time. Choose **Show it all** to turn it off.

### Changed

- The right-click menu in the file list opens where you click, also on favourites and recent files. Right-click
  beside the files to make a new file or folder.

## 0.6.0

### Added

- Open a markdown file from Finder: double-click it, choose mdHaus under **Open With**, or drag it to the Dock icon.
- A file is marked **Unread** in the file list when another app, an AI or a pull has changed it since you last
  opened it, also while mdHaus was closed. The number of them is on the Files icon.
- What's new in each version, in the app. Open it from the **Help** menu or the command palette.

### Changed

- Reading mode shows nothing but the text, larger and with more air, so there is nothing to distract you. Choose
  **Read** above the document, and press Esc when you are done.
- The changes of a file are shown in the window instead of in a dialog. Choose one file after another in the Git
  panel, and press Esc to get back to the document.
- A deleted file goes to the Trash, so you can bring it back in Finder. Before, it was gone at once.

### Fixed

- Diagrams are drawn in print, PDF and exported HTML. Before, they were shown as code.
- Print has dark text on white paper, also when mdHaus is dark. Before, the text was pale and hard to read.
- The date field in the metadata panel has the same height as the other fields.
- A placeholder such as `<song_name>` is shown in the preview. Before, it disappeared.

## 0.5.0

### Added

- Read a VitePress site in mdHaus. The files are listed in the order of the site's sidebar, boxes such as
  `::: tip` and code tabs look as they do on the site, and Vue components are shown by name. mdHaus reads the
  config but never runs it.
- Colors in the preview: a color in inline code, such as `#3b82f6`, gets a swatch in front of it, and `:::colors`
  blocks are shown as palettes and tables. It also works in print and exported HTML. Type `/` in the editor to
  insert them.
- Contrast between colors: `:::colors-contrast` shows the ratio of each pair, and whether it meets WCAG AA or AAA.
- An example project opens the first time you start mdHaus: six short pages you can change, in all six languages.
  Find it again on the start page, or as **Open the example** in the command palette.
- A help page with everything mdHaus can do, in all six languages. Open it from the **Help** menu, the
  question mark at the top, or the command palette.
- More AIs to send to: Codex, Gemini, Gemini CLI, Kiro, LM Studio, Mistral Vibe, Ollama, opencode, Visual
  Studio Code, and any chat in the browser. Those on your Mac are at the top of the list.
- Copy text for AI: copies the file or the selected lines, ready to paste into any chat.

### Changed

- No AI is chosen in advance. mdHaus asks the first time you send something. A choice you have made is kept.
- A chat such as ChatGPT or Claude Desktop gets the text instead of a reference it cannot read.

### Fixed

- A link in the preview opens the file it points to, or your browser. Before, it could replace the whole app
  window.
- Paragraphs in the preview have space between them.
- The menu of a file near the bottom of the list opens upwards, so all of it can be seen.
- A double-click on a button that closes a dialog no longer clicks what is under it.
- A click in the outline no longer pushes the top of the window out of view when the file list is long.
- Comments in code blocks no longer show up as headings in the outline.
- A long file name no longer runs under the copy button in the title bar of the editor.

## 0.4.1

### Changed

- mdHaus comes from 30blackbirds, also in Homebrew: `brew install --cask 30blackbirds/tap/open-mdhaus`. Your
  settings and recent folders come along the first time you open the new version.
- The last commit and the repositories on GitHub show the date when it is more than a week ago.

### Fixed

- Escape closes a dialog from the moment it opens.

## 0.4.0

### Added

- Connect your GitHub account in Settings with a code in the browser. The access is kept in the macOS
  keychain, and you choose on GitHub which repositories mdHaus may use.

- Create a docs repository on GitHub from the start screen: choose the name, who can see it and what to
  start with, and begin to write in a folder on your Mac that is already committed and pushed.

- Open a repository from GitHub: find it in the list, and mdHaus gets it onto your Mac, or opens the folder
  if you have it already.

- Publish a folder that is only on your Mac to GitHub from the Git panel. You see which files are included
  before anything is sent.

### Fixed

- Escape closes a dialog also after a click inside it, and Tab stays in the dialog.

## 0.3.0

### Added

- A lamp on every file shows if it is unsaved, saved or committed. It is the same in the tabs, the
  file tree, the Git panel and the status bar, and is explained below the tree.

- Suggestions while you write. Type `/` for all syntax, `[[` for notes, three backticks for code
  languages, or start a line with `#`, `-`, `|` or `$`. In `tags: [` it suggests the tags you already
  use. Turn it off in Settings.

### Fixed

- A commit made in another app shows as soon as mdHaus is in front again.

- The time of the last commit in the status bar follows the language of the app.

## 0.2.0

Includes everything under 0.1.2, which was not published on its own.

### Added

- New look in the style of a classic Mac: the editor, the preview and every dialog are windows with a
  striped title bar and a close box, on a dotted desk. Navy outlines, gold for the selected row, and
  the system's own font.
- New layout: a menu bar with the folder, export and search, a bar with the open files and Save and
  Commit, a rail with Files, Search, Git and Tags, and a document panel with Outline, Links, Metadata
  and Syntax that opens from its own icons.
- The close box hides the editor or the preview, and closes the file when only one of them is open.
- Start screen with recent folders and a short guide.
- Copy the relative or full path of a file.
- Send a file or the selected lines to Claude Desktop, Claude Code, ChatGPT, Cursor or another app.
- Search results show the matching lines and open the file at the line.
- Settings (⌘,) collect theme, font size, language, AI app, spell check and automatic backup.
- Messages about failed actions stay until they are closed, and offer to try again where possible.
- Reading mode and focus mode, both left with Escape.

### Changed

- Deleting a file asks in the app, and says when the file has unsaved changes.
- The difference view shows only the changed places, with line numbers.
- Diagrams follow the light and dark theme.
- A title in the metadata that is repeated as the first heading is listed once in the outline.
- Newer versions of Mermaid (diagrams), KaTeX (formulas), the text editor and Tauri.
- The app icon is the mdHaus logo.
- Pixel icons in the whole app. Git has its own icon, and its number shows only when files have
  changed.
- Edges of fields, focus rings, secondary text and comments in the editor are easier to see, in both
  themes.

### Fixed

- Files with unsaved changes are kept when their folder is closed.
- The list of changed Git files follows changes made by other apps.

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
