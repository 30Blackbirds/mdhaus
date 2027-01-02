## Get started

mdHaus is an app for writing and reading markdown. Open a folder on your Mac, write in the editor, and see the result next to it.

- {folder.open}: choose a folder with markdown files. The files are shown on the left.
- {file.open}: open a single file. You can also double-click a markdown file in Finder, or drag it to mdHaus in the Dock. If it opens in another app, choose **Get Info** in Finder and then mdHaus under **Open with**.
- {folder.newDocs}: create a repository for documentation on GitHub, and start writing.
- {folder.openFromGithub}: get one of your repositories onto your Mac.
- {help.example}: come back to the example from the first start. Your changes to it are kept.

**The left side is the folder.** Here you find {panels.files}, {panels.search}, {panels.git} and {panels.tags}. Click an active icon again to hide the panel.

**The right side is the document.** Here you find {panels.outline}, {panels.links}, {panels.metadata} and {panels.syntax} for the open file.

Three shortcuts are good to know:

- {help.palette}: find every function and every file. Type a few letters of what you are looking for.
- {help.shortcuts}: see all shortcuts.
- {help.news}: see what is new in each version.
- {view.closePanel}: close what is open.

You can always find this page again under {help.guide}.

## Write

Write in the editor. The preview follows while you write, and the two sides scroll together. Click a heading in the preview to jump to it in the editor.

- **Suggestions:** type `/` for all syntax, `[[` for notes in the folder, and three backticks for code languages. The command is called {settings.suggestSyntax}.
- **Images:** drag an image into the editor. mdHaus puts it next to the file and inserts the link.
- **Links between notes:** type `[[name]]`, and click the link in the preview to open the note.
- **Tasks, tables, formulas and diagrams:** the preview shows task lists, tables, formulas with KaTeX and diagrams with Mermaid.
- **Colors:** a color in code, such as `#3b82f6`, gets a swatch in front of it, and `:::colors` shows a whole palette. `:::colors-contrast` shows whether two colors can be read together.
- {settings.spellcheck}: see spelling mistakes in the editor.
- {view.syntax}: see the most important markdown next to your text. The link at the bottom opens the full guide.

## Files and folders

- {file.new}: choose between a blank file, a note, meeting notes and a blog post.
- {folder.new}: create a folder in the open folder.
- {file.rename}: type a new folder in front of the name to move the file.
- {file.delete}: mdHaus asks first, and moves the file to the Trash. You can bring it back in Finder.
- {file.favourite}: favourites are at the top of the file list.
- {file.next} and {file.previous}: go through the files in the folder.
- {file.copyPath} and {file.copyFullPath}: get the path of the file, ready to paste somewhere else.
- {folder.files}: show the file list.
- **Unread:** the file is new, or was changed by another app, an AI or {git.pull}, since you last opened it. The mark goes away when you open the file.
- {folder.close}: close the folder. The files stay on your Mac.

Right-click a file to see what you can do with it. Right-click beside the files to make a new one.

Open files are tabs above the text. Files that `.gitignore` leaves out are not shown.

## Search and find

- {document.find}: find and replace in the open file.
- {document.searchAll}: search names and text in the whole folder. Click a line to open the file there.
- {folder.tags}: see all tags in the folder, and choose one to see only the files with that tag. A tag is `#word` in the text or `tags:` at the top of the file.
- {help.palette}: type a part of a file name to open the file.

## About the document

- {view.documentPanel}: show or hide the panel on the right.
- {document.outline}: see the headings, and click to jump to them.
- {document.backlinks}: see the files that link to the open file.
- {document.metadata}: edit title, date, author and tags without writing YAML.

The number of words and the reading time are at the bottom of the window. In a Git repository you also see who changed the file last.

## Saving and safety

mdHaus saves when you ask it to, and not by itself.

- {file.save}: save the open file.
- {file.saveAs}: save under another name.
- {document.diff}: see what you have changed since you saved or committed. The changes are shown in the window; close them to get back to the document.
- {settings.autoBackup}: get a copy in `.open-mdhaus-backup/` every time a file is overwritten.

**The lamps** show if a file is unsaved, saved or committed. They are explained below the file list.

**If you close with unsaved changes,** you can save, close without saving, or go back.

**If another app changes a file,** mdHaus loads the new version. If you have unsaved changes in the file, you choose what to keep.

## AI

Hand over a file or some lines to the AI you use. Select text first if it is only about some lines.

The first time, mdHaus asks which AI you use. Those on your Mac are at the top. If yours is not in the list, choose **{settings.aiOther}**

- **If your AI can read the folder,** it gets a reference to the file and the lines. This is for code editors and AIs in Terminal.
- **If it is a chat,** it gets the text itself. This is also for chats in the browser and models on your own Mac.

What you can do:

- {ai.send}: does what you have chosen in the settings: copies, or copies and opens the app.
- {ai.copy}: copies the reference, for example `notes/meeting.md lines 19-23`. The form suits your AI.
- {ai.copyText}: copies the text with the name of the file on top. It works in every chat.
- {ai.open}: copies, and opens the app.
- {ai.settings}: choose another AI.

mdHaus does not send your text anywhere itself. You do that when you paste it.

## Git and GitHub

If the folder is a Git repository, you can keep versions of the files and share them.

- {git.changes}: see which files have changed, and who has contributed.
- {git.commit}: choose files, write a message, and keep a version. Unsaved files are saved first.
- {git.push}: send your commits to GitHub.
- {git.pull}: get what others have made.
- {git.github}: see the repository in the browser.
- {git.publish}: put a folder that is only on your Mac on GitHub. You see the list of files before anything is sent.

**Connect GitHub** under {settings.open}. You type a code in the browser and choose which repositories mdHaus may use. The access is kept in the keychain on your Mac, and you can remove it again.

## VitePress

Open a folder with a VitePress site, and read it as documentation instead of loose files. You do not need to start a server.

- {files.viewSite} shows the pages in the same order as on the website. Pages that are not in the menu come last.
- {files.viewFolders} shows the files as they are on disk. If you open a whole repository, mdHaus starts here.
- Boxes, code tabs and links between pages work in the preview.

**What mdHaus cannot do:**

- Vue components do not run. They are shown as a box with their name and content.
- The menu must be in the config file itself. If it is imported or generated, you see the folders.
- `{{ }}`, `[[toc]]`, `<<<`, line highlighting and sites in several languages are not supported.

## Print and export

- {export.print}: print what you see in the preview.
- {export.pdf}: mdHaus uses the print dialog in macOS. Choose **PDF › Save as PDF** at the bottom.
- {export.html}: save the document as an HTML file.
- {export.toc}: save the headings as a table of contents.

## View and settings

- {view.layout.split}, {view.layout.editor} and {view.layout.preview}: choose what you want to see.
- {view.readOnly}: show only the text, large and calm, without panels and buttons. The document is locked meanwhile. Press Esc when you are done.
- {view.readingAid}: the reading aid dims everything but the paragraph you are reading. It follows when you scroll. The up and down arrows move one paragraph at a time, and a click chooses a paragraph. The button is at the bottom in reading mode.
- {view.focus}: write without panels and buttons around the text.
- {view.leftPanel}: show or hide the panel on the left.
- {settings.fontSize.increase} and {settings.fontSize.decrease}: make the text in the editor larger or smaller.
- {settings.open}: choose theme, language, AI app, spell check and backup.

mdHaus comes in Danish, Swedish, Norwegian, English, German and Spanish, with a light and a dark theme.
