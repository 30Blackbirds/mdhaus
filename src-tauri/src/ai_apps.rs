use crate::workspace_scan::is_markdown_file;
use std::path::{Path, PathBuf};
use std::process::Command;

/// The app a file is opened with, and what it is given.
#[derive(Debug, PartialEq)]
struct OpenRequest {
    app: String,
    target: PathBuf,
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
    let app = match app_id {
        "claude" => "Claude".to_string(),
        "chatgpt" => "ChatGPT".to_string(),
        "cursor" => "Cursor".to_string(),
        // Claude Code runs in a terminal, so it gets the folder instead of the file.
        "claude-code" => "Terminal".to_string(),
        "other" => {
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
    let is_right_kind = if app_id == "claude-code" {
        target.is_dir()
    } else {
        target.is_file() && is_markdown_file(&target)
    };
    if !is_right_kind {
        return Err("Only markdown files and folders can be sent to an app.".to_string());
    }

    Ok(OpenRequest { app, target })
}

/// Open a markdown file, or for Claude Code a folder, in one of the known apps.
pub fn open_in_app(app_id: &str, path: &str, picked_app: Option<&str>) -> Result<(), String> {
    let request = build_request(app_id, path, picked_app, &application_folders())?;

    // Arguments go straight to `open`, never through a shell.
    let output = Command::new("/usr/bin/open")
        .arg("-a")
        .arg(&request.app)
        .arg(&request.target)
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
        let request = fixture.request("claude", "notes.md", None).unwrap();
        assert_eq!(request.app, "Claude");
        assert!(request.target.ends_with("notes.md"));
    }

    #[test]
    fn gives_claude_code_a_folder() {
        let fixture = Fixture::new("terminal");
        assert_eq!(
            fixture.request("claude-code", "", None).unwrap().app,
            "Terminal"
        );
        assert!(fixture.request("claude-code", "notes.md", None).is_err());
    }

    #[test]
    fn rejects_unknown_apps_and_other_files() {
        let fixture = Fixture::new("rejects");
        assert!(fixture.request("Calculator", "notes.md", None).is_err());
        assert!(fixture.request("claude", "song.mp3", None).is_err());
        assert!(fixture.request("claude", "missing.md", None).is_err());
        assert!(fixture.request("claude", "", None).is_err());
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
