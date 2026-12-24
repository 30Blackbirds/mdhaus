# open mdHaus

Open-source macOS markdown editor with a split-pane live preview. Built with **Tauri**, **Rust**, **Vue 3**, and the [Grundtone](https://grundtone.com) design system.

## Features

- Side-by-side editor and live preview
- Resizable split pane
- File tree sidebar for quick navigation between markdown files
- Command palette (⌘K) and keyboard shortcuts for files, navigation, and panels
- **Live disk sync** — external changes reload automatically (with conflict prompt when unsaved)
- **Asks before you lose text** — closing the window or quitting with unsaved changes lets you save,
  close without saving, or go back
- **Optional automatic backup** before each save (see [Backups](#backups))
- **Multi-language UI** — Danish, Swedish, Norwegian, English, German, Spanish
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
brew tap klanghaus/tap
brew install --cask open-mdhaus
```

Requires a [GitHub release](https://github.com/KlangHaus/mdhaus/releases) (tag `v*`, built by CI).

### Release (maintainers)

1. Set the same version in `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and
   `src-tauri/Cargo.lock`, and give it a heading in `CHANGELOG.md`. A test checks that they match.
2. When that is on `main`, tag it and push the tag: `git tag vX.Y.Z && git push origin vX.Y.Z`
3. The [Release workflow](.github/workflows/release.yml) builds and publishes the release.
4. Update the cask checksums: `./scripts/update-cask-sha.sh vX.Y.Z`
5. Push `homebrew-tap/` to the tap repository.

Optional: add Apple code-signing secrets (`APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID`) for notarized builds without Gatekeeper warnings.

## Backups

Turn on **Enable auto-backup** in the "…" menu. mdHaus then copies a file to `.open-mdhaus-backup/`
before it is overwritten. The folder is at the root of the Git repository, or next to the file when
there is none. Git ignores it, and it is not shown in the file tree.

Each copy has the time in UTC in its name, such as `notes.2026-12-23T140509.123Z.md`. The newest 20
copies of a file are kept, and the first copy of each day for the 30 latest days. To get a text back,
open the copy in Finder or a terminal and copy it into your file.

## Project structure

```
mdhaus/
├── src/                 # Vue frontend
│   ├── commands/        # Command registry: palette, shortcuts, menus
│   ├── components/      # Editor, preview, modals, shell
│   ├── composables/     # Workspace, shortcuts, Tauri integration
│   ├── lib/             # Markdown renderer, helpers
│   └── i18n/            # Locales (da, sv, nb, en, de, es)
└── src-tauri/           # Rust backend (I/O, watch, menu)
```

## License

MIT — see [LICENSE](./LICENSE).
