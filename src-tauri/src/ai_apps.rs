use crate::workspace_scan::is_markdown_file;
use std::path::{Path, PathBuf};
use std::process::Command;

/// What is opened. A chat only gets what the user pastes, so it has no target.
#[derive(Debug, PartialEq)]
struct OpenRequest {
    app: String,
    target: Option<PathBuf>,
}

/// How a known AI is started. The ids are the same as in `aiReference.ts`.
#[derive(Clone, Copy)]
enum Program {
    /// A program with a chat.
    Chat(&'static str),
    /// A program that opens files.
    Editor(&'static str),
    /// A command that is run in the folder.
    Terminal(&'static str),
}

const KNOWN_APPS: [(&str, Program); 13] = [
    ("chatgpt", Program::Chat("ChatGPT")),
    ("claude-code", Program::Terminal("claude")),
    ("claude", Program::Chat("Claude")),
    ("codex", Program::Terminal("codex")),
    ("cursor", Program::Editor("Cursor")),
    ("gemini", Program::Chat("Gemini")),
    ("gemini-cli", Program::Terminal("gemini")),
    ("kiro", Program::Editor("Kiro")),
    ("lm-studio", Program::Chat("LM Studio")),
    ("mistral-vibe", Program::Terminal("vibe")),
    ("ollama", Program::Chat("Ollama")),
    ("opencode", Program::Terminal("opencode")),
    ("vscode", Program::Editor("Visual Studio Code")),
];

/// Where commands are usually installed. An app does not get the `PATH` of the user's shell.
fn command_folders(home: &Path) -> Vec<PathBuf> {
    let mut folders = vec![
        PathBuf::from("/opt/homebrew/bin"),
        PathBuf::from("/usr/local/bin"),
    ];
    for folder in [
        ".local/bin",
        ".bun/bin",
        ".npm-global/bin",
        ".opencode/bin",
        ".claude/local",
    ] {
        folders.push(home.join(folder));
    }
    if let Ok(versions) = std::fs::read_dir(home.join(".nvm/versions/node")) {
        folders.extend(versions.flatten().map(|version| version.path().join("bin")));
    }
    folders
}

fn find_installed(applications: &[PathBuf], commands: &[PathBuf]) -> Vec<&'static str> {
    let is_in =
        |folders: &[PathBuf], name: &str| folders.iter().any(|folder| folder.join(name).exists());
    KNOWN_APPS
        .iter()
        .filter(|(_, program)| match program {
            Program::Chat(name) | Program::Editor(name) => {
                is_in(applications, &format!("{name}.app"))
            }
            Program::Terminal(command) => is_in(commands, command),
        })
        .map(|(id, _)| *id)
        .collect()
}

/// The known AIs that are on this Mac. Only looks for their files; nothing is started.
pub fn installed() -> Vec<&'static str> {
    let home = std::env::var_os("HOME")
        .map(PathBuf::from)
        .unwrap_or_default();
    find_installed(&application_folders(), &command_folders(&home))
}

/// Where a program picked by the user may live.
fn application_folders() -> Vec<PathBuf> {
    let mut folders = vec![
        PathBuf::from("/Applications"),
        PathBuf::from("/System/Applications"),
    ];
    if let Some(home) = std::env::var_os("HOME") {
        folders.push(PathBuf::from(home).join("Applications"));
    }
    folders
}

/// Resolve a picked program to a real `.app` in one of `folders`.
fn resolve_picked_app(path: &str, folders: &[PathBuf]) -> Result<PathBuf, String> {
    let app = Path::new(path)
        .canonicalize()
        .map_err(|error| error.to_string())?;
    let is_app = app.is_dir() && app.extension().is_some_and(|extension| extension == "app");
    let is_allowed = folders
        .iter()
        .filter_map(|folder| folder.canonicalize().ok())
        .any(|folder| app.starts_with(folder));

    if is_app && is_allowed {
        Ok(app)
    } else {
        Err("Choose a program in the Applications folder.".to_string())
    }
}

fn build_request(
    app_id: &str,
    path: &str,
    picked_app: Option<&str>,
    folders: &[PathBuf],
) -> Result<OpenRequest, String> {
    let known = KNOWN_APPS
        .iter()
        .find(|(id, _)| *id == app_id)
        .map(|(_, program)| *program);
    let app = match (known, app_id) {
        (Some(Program::Chat(name)), _) => {
            return Ok(OpenRequest {
                app: name.to_string(),
                target: None,
            })
        }
        (Some(Program::Editor(name)), _) => name.to_string(),
        (Some(Program::Terminal(_)), _) => "Terminal".to_string(),
        (None, "other") => {
            let picked = picked_app.ok_or("No program is chosen.")?;
            resolve_picked_app(picked, folders)?
                .to_string_lossy()
                .to_string()
        }
        _ => return Err("Unknown app.".to_string()),
    };

    let target = Path::new(path)
        .canonicalize()
        .map_err(|error| error.to_string())?;
    // What runs in a terminal gets the folder instead of the file.
    let is_right_kind = if matches!(known, Some(Program::Terminal(_))) {
        target.is_dir()
    } else {
        target.is_file() && is_markdown_file(&target)
    };
    if !is_right_kind {
        return Err("Only markdown files and folders can be sent to an app.".to_string());
    }

    Ok(OpenRequest {
        app,
        target: Some(target),
    })
}

/// Open one of the known apps: a chat as it is, an editor with the file, a terminal in the folder.
pub fn open_in_app(app_id: &str, path: &str, picked_app: Option<&str>) -> Result<(), String> {
    let request = build_request(app_id, path, picked_app, &application_folders())?;

    // Arguments go straight to `open`, never through a shell.
    let output = Command::new("/usr/bin/open")
        .arg("-a")
        .arg(&request.app)
        .args(&request.target)
        .output()
        .map_err(|error| error.to_string())?;

    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).trim().to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    /// A folder with a markdown file, another file and two programs, removed again when dropped.
    struct Fixture(PathBuf);

    impl Fixture {
        fn new(name: &str) -> Self {
            let root =
                std::env::temp_dir().join(format!("mdhaus-ai-apps-{name}-{}", std::process::id()));
            fs::create_dir_all(root.join("Applications/Editor.app")).unwrap();
            fs::create_dir_all(root.join("elsewhere/Editor.app")).unwrap();
            fs::write(root.join("notes.md"), "# Notes").unwrap();
            fs::write(root.join("song.mp3"), "Not text").unwrap();
            Self(root)
        }

        fn path(&self, relative: &str) -> String {
            self.0.join(relative).to_string_lossy().to_string()
        }

        fn request(
            &self,
            app: &str,
            path: &str,
            picked: Option<&str>,
        ) -> Result<OpenRequest, String> {
            let picked = picked.map(|relative| self.path(relative));
            build_request(
                app,
                &self.path(path),
                picked.as_deref(),
                &[self.0.join("Applications")],
            )
        }
    }

    impl Drop for Fixture {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    #[test]
    fn opens_a_markdown_file_in_a_known_app() {
        let fixture = Fixture::new("known");
        let request = fixture.request("cursor", "notes.md", None).unwrap();
        assert_eq!(request.app, "Cursor");
        assert!(request.target.unwrap().ends_with("notes.md"));
    }

    #[test]
    fn opens_a_chat_without_the_file() {
        let fixture = Fixture::new("chat");
        for id in ["chatgpt", "claude", "gemini", "lm-studio", "ollama"] {
            assert_eq!(fixture.request(id, "notes.md", None).unwrap().target, None);
        }
    }

    #[test]
    fn finds_what_is_installed() {
        let fixture = Fixture::new("installed");
        fs::create_dir_all(fixture.0.join("Applications/Kiro.app")).unwrap();
        fs::write(fixture.0.join("codex"), "").unwrap();
        let found = find_installed(
            &[fixture.0.join("Applications")],
            std::slice::from_ref(&fixture.0),
        );
        assert_eq!(found, ["codex", "kiro"]);
    }

    #[test]
    fn gives_a_terminal_the_folder() {
        let fixture = Fixture::new("terminal");
        for id in [
            "claude-code",
            "codex",
            "gemini-cli",
            "mistral-vibe",
            "opencode",
        ] {
            assert_eq!(fixture.request(id, "", None).unwrap().app, "Terminal");
            assert!(fixture.request(id, "notes.md", None).is_err());
        }
    }

    #[test]
    fn rejects_unknown_apps_and_other_files() {
        let fixture = Fixture::new("rejects");
        assert!(fixture.request("Calculator", "notes.md", None).is_err());
        assert!(fixture.request("cursor", "song.mp3", None).is_err());
        assert!(fixture.request("cursor", "missing.md", None).is_err());
        assert!(fixture.request("cursor", "", None).is_err());
    }

    #[test]
    fn accepts_a_picked_program_only_from_the_applications_folders() {
        let fixture = Fixture::new("picked");
        let pick = |app| fixture.request("other", "notes.md", app);
        assert!(pick(Some("Applications/Editor.app"))
            .unwrap()
            .app
            .ends_with("Editor.app"));
        assert!(pick(Some("elsewhere/Editor.app")).is_err());
        assert!(pick(Some("Applications/../elsewhere/Editor.app")).is_err());
        assert!(pick(Some("notes.md")).is_err());
        assert!(pick(None).is_err());
    }
}
