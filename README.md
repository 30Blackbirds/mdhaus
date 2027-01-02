# open mdHaus

Open-source macOS markdown editor with a split-pane live preview. Built with **Tauri**, **Rust**, **Vue 3**, and the [Grundtone](https://grundtone.com) design system.

## Features

- Side-by-side editor and live preview, or one of them alone; drag the divider to resize
- **Files, search, Git and tags** on the left, one panel at a time
- **Reads VitePress sites:** pages in the order of the sidebar, boxes, code tabs and links (see
  [VitePress](#vitepress))
- **Outline, backlinks, metadata and syntax help** for the open document on the right
- Command palette (⌘K) that finds every function and file, and shortcuts for the common ones
- **Hand a file or selection to the AI you use:** a reference for an AI that can read the folder, the text
  itself for a chat (see [Sending to an AI](#sending-to-an-ai))
- Commit, push, pull and compare with the last commit
- **Suggestions while you write:** type `/` for syntax, `[[` for notes, or three backticks for code languages
- A lamp on every file: unsaved, saved, or committed
- **Unread files are marked** when another app, an AI or a pull has changed them
- Open markdown files from Finder, and get deleted files back from the Trash
- Reading mode with nothing but the text on the screen and a reading aid that dims everything but the paragraph you
  are reading, and focus mode for writing without distractions
- Light and dark theme
- **Live disk sync** — external changes reload automatically (with conflict prompt when unsaved)
- **Asks before you lose text** — closing the window or quitting with unsaved changes lets you save,
  close without saving, or go back
- **Optional automatic backup** before each save (see [Backups](#backups))
- **Multi-language UI** — Danish, Swedish, Norwegian, English, German, Spanish
- **An example project** that opens the first time, with pages to try things on
- **Help in the app** with everything mdHaus can do, under **Help** in the menu bar
- Native macOS menus
- Rust file I/O and filesystem watching via Tauri
- Grundtone UI components and prose styling

## Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [pnpm](https://pnpm.io/) 10+ (`corepack enable` or `brew install pnpm`)
- [Rust](https://www.rust-lang.org/) (install via Homebrew: `brew install rust`)
- macOS (primary target)

## Development

```bash
cd mdhaus
pnpm install
pnpm tauri:dev
```

Web-only (no Tauri shell):

```bash
pnpm dev
```

## Build

```bash
pnpm tauri:build
```

The packaged app is written to `src-tauri/target/release/bundle/` as **open mdHaus.app**.

## Install (Homebrew)

```bash
brew install --cask 30blackbirds/tap/open-mdhaus
```

Use the full name: Homebrew refuses the short name from a tap it does not trust yet.

Or download the `.dmg` from [Releases](https://github.com/30Blackbirds/mdhaus/releases).

### The first time you open it

mdHaus is not notarized by Apple yet, so macOS stops it the first time you open a new version. Open it
once and close the message, then choose **Open Anyway** in **System Settings → Privacy & Security**.

### App icon

`app-icon.svg` is the source. After a change, make the other sizes and commit those in
`src-tauri/icons` that changed:

```bash
rsvg-convert -w 1024 app-icon.svg -o app-icon.png
pnpm tauri icon app-icon.png
```

### Release (maintainers)

1. Set the same version in `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and
   `src-tauri/Cargo.lock`, and give it a heading in `CHANGELOG.md`. A test checks that they match. The app
   shows the changelog under **What's new**, except what is under `Unreleased`.
2. When that is on `main`, tag it and push the tag: `git tag vX.Y.Z && git push origin vX.Y.Z`
3. The [Release workflow](.github/workflows/release.yml) builds and publishes the release.
4. In a checkout of [the tap](https://github.com/30Blackbirds/homebrew-tap), update the version and the
   checksums: `./scripts/update-cask-sha.sh vX.Y.Z path/to/homebrew-tap/Casks/open-mdhaus.rb`
5. Commit and push the tap.

Optional: add Apple code-signing secrets (`APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID`) for notarized builds without Gatekeeper warnings.

## Sending to an AI

Press ⇧⌘L, or choose **Send to …** in the menu of a file. Select text first to send only those lines. The
first time, mdHaus asks which AI you use; no AI is chosen in advance. Those it finds on your Mac are at the
top of the list. You can change it under **Settings** (⌘,).

| Your AI | What it gets | Apps |
| --- | --- | --- |
| Opens files in a folder | A reference | Cursor, Kiro, Visual Studio Code, or any app you pick |
| Runs in Terminal | A reference, and Terminal opens in the folder | Claude Code, Codex, Gemini CLI, Mistral Vibe, opencode |
| Is a chat | The text, with its place on top | ChatGPT, Claude Desktop, Gemini, LM Studio, Ollama, or any chat in the browser |

The reference is written the way the AI reads it: `@notes/meeting.md#L19-23`, `@notes/meeting.md lines 19-23`
or `notes/meeting.md lines 19-23`. **Copy text for AI** in the command palette always copies the text.

Under **Settings** you also choose whether Send only copies, or opens the app too. mdHaus sends nothing over
the network: it copies text and asks macOS to open an app on your Mac.

To add an AI, add it to `src/lib/aiReference.ts` and to the allow-list in `src-tauri/src/ai_apps.rs`.

## GitHub

Choose **Connect GitHub…** in **Settings** (⌘,). mdHaus shows a code, and you enter it on github.com to
approve the app. There is no mdHaus server: the app talks straight to GitHub, and only after you connect.

You choose on GitHub which repositories mdHaus may use. In those it can read and write files and change
settings, because GitHub only allows creating repositories together with that access.

The access is kept in the macOS keychain, renews itself, and is not available to the page that shows
your documents. **Disconnect** removes it from your Mac. To remove the app from your account as well,
open **Settings → Applications** on GitHub. After an update macOS can ask once if the new version may
read the keychain, because the app is not signed with an Apple Developer certificate.

### A new docs repository

**New docs repository…** is on the start screen and in the command palette (⌘K). Choose the account, a
name, who can see it, and what to start with: a front page alone, with a guide, or with guides, reference
and glossary. mdHaus creates the repository on GitHub, puts the files in a new folder on your Mac, commits
them and pushes. Nothing is written to a folder that already exists. If the push fails, the folder is
ready on your Mac and you can push again.

The account must have let mdHaus in on GitHub, and an owner may have to approve it for an organization.

### Open from GitHub

**Open from GitHub…** is in the same places. It lists the repositories mdHaus may use, the latest changed
first. Choose one, and mdHaus gets it into a folder on your Mac and opens it. A repository you have already
is opened where it is: mdHaus looks in your recent folders and in the folder it saves repositories in.
Nothing is written to a folder that already exists.

### Publish to GitHub

When the open folder is only on your Mac, the Git panel offers **Publish to GitHub…**. Choose the account,
a name and who can see it, and look through the files that are included. mdHaus creates the repository on
GitHub, commits those files and pushes them. From then on the folder has Pull and Push like any other.

- Files that Git ignores stay out, and so do `.DS_Store` and repositories inside the folder.
- A folder that is in Git already keeps its branch, and its earlier versions are sent too.
- GitHub does not take files over 100 MB, so mdHaus asks you to move them first.
- A folder inside a larger repository cannot be published alone. Open the whole repository instead.

### Pull and push

Pull and push need Git on your Mac. In repositories made, fetched or published by mdHaus they use its access to GitHub, marked by
`mdhaus.github` in the Git settings of the repository. In all others Git uses its own sign-in, as before.

## Colors

A color in inline code gets a swatch in front of it: hex, `rgb()`, `hsl()`, `oklch()`, `oklab()`, color names and
Tailwind classes such as `bg-blue-500`. Blocks with `:::colors`, `:::colors-strip`, `:::colors-compare` and
`:::colors-contrast` are shown as palettes and tables, in the preview, in print and in exported HTML. Type `/` or `:::` in the editor to
insert a color, a palette or a table.

`:::colors-contrast` shows how well two colors can be read together: the ratio, and whether it meets WCAG AA or AAA.

This comes from [markdown-swatches](https://github.com/30Blackbirds/markdown-swatches), so a site with that plugin
looks the same in mdHaus. Not shown yet: tooltips, swatches in fenced code blocks, and the ratio of colors written as
`var(--name)`.

## VitePress

Open the folder that holds `.vitepress`, and mdHaus shows the pages in the order of the site's sidebar. Pages
that are not in the sidebar come last, and a link without a file is marked. Switch to **Folders** to see the
files as they are on disk; that is also how a site deeper in the open folder starts.

In the preview, in print and in exported HTML, the pages of the site have:

- boxes (`::: tip`, `info`, `warning`, `danger`, `details`) and GitHub alerts (`> [!NOTE]`)
- code groups as tabs
- links between pages, with or without `.md`, and headings with their own id (`{#id}`)
- Vue components as a box with their name, attributes and content; `<script>` and `<style>` are hidden

mdHaus reads `.vitepress/config` as text and never runs it. It understands a sidebar that is written in that
file, also through constants and functions there. A sidebar that is imported from another file or generated is
not read, and you see the folders instead. Not supported yet: live components, `{{ }}`, `[[toc]]`, `<<<`
includes, line highlighting, `locales` and `rewrites`.

## Help page

The help in the app is in `src/help/`, with one markdown file for each language. Write `{file.save}` for the name
and shortcut of a command, and `{panels.files}` for a text in the app. A new command must be in all six files, or
the tests fail.

## Example project

The first time mdHaus starts, it opens a folder with six pages to try things on. The text is in `src/example/`, with
one file for each language, where each `# ` heading starts a page. It uses the same names in braces as the help page.
The folder is in `~/Library/Application Support/com.30blackbirds.open-mdhaus/examples`. Opening the example again
adds the pages that are missing and leaves the others alone.

## Backups

Turn on **Auto-backup before saving** in **Settings** (⌘,). mdHaus then copies a file to
`.open-mdhaus-backup/` before it is overwritten. The folder is at the root of the Git repository, or next to the file when
there is none. Git ignores it, and it is not shown in the file tree.

Each copy has the time in UTC in its name, such as `notes.2026-12-23T140509.123Z.md`. The newest 20
copies of a file are kept, and the first copy of each day for the 30 latest days. To get a text back,
open the copy in Finder or a terminal and copy it into your file.

## Project structure

```
mdhaus/
├── src/                 # Vue frontend
│   ├── commands/        # Command registry: palette, shortcuts, menus
│   ├── components/      # AppShell, top bar, panels, editor, preview, dialogs
│   ├── composables/     # Workspace, shortcuts, Tauri integration
│   ├── example/         # The example project, one file for each language
│   ├── help/            # The help page, one file for each language
│   ├── lib/             # Markdown renderer, helpers
│   └── i18n/            # Locales (da, sv, nb, en, de, es)
└── src-tauri/           # Rust backend (I/O, watch, menu, GitHub sign-in)
```

## License

MIT — see [LICENSE](./LICENSE).
