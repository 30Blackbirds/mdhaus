//! Files opened from outside mdHaus: a double-click in Finder, "Open With", or a drop on the Dock icon.

use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::State;

/// Files that wait for the window. macOS sends them before the window is ready when they start mdHaus.
#[derive(Default)]
pub struct OpenedFiles(Mutex<Vec<String>>);

impl OpenedFiles {
    /// Keeps the files, with the paths that the file list uses. Folders are left out.
    #[cfg_attr(not(target_os = "macos"), allow(dead_code))]
    fn add(&self, paths: impl IntoIterator<Item = PathBuf>) {
        let files = paths
            .into_iter()
            .map(|path| path.canonicalize().unwrap_or(path))
            .filter(|path: &PathBuf| !Path::is_dir(path))
            .map(|path| path.to_string_lossy().to_string());
        self.0.lock().unwrap().extend(files);
    }

    fn take(&self) -> Vec<String> {
        std::mem::take(&mut self.0.lock().unwrap())
    }
}

/// The files that wait, each of them only once.
#[tauri::command]
pub fn take_opened_files(files: State<'_, OpenedFiles>) -> Vec<String> {
    files.take()
}

#[cfg(target_os = "macos")]
pub fn on_run_event(app: &tauri::AppHandle, event: tauri::RunEvent) {
    use tauri::{Emitter, Manager};

    if let tauri::RunEvent::Opened { urls } = event {
        app.state::<OpenedFiles>()
            .add(urls.iter().filter_map(|url| url.to_file_path().ok()));
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.unminimize();
            let _ = window.set_focus();
            let _ = window.emit("files-opened", ());
        }
    }
}

#[cfg(not(target_os = "macos"))]
pub fn on_run_event(_app: &tauri::AppHandle, _event: tauri::RunEvent) {}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_dir::TestDir;

    #[test]
    fn gives_each_file_once_and_leaves_folders_out() {
        let dir = TestDir::new("opened");
        let song = dir.write("Ace of Spades.md", "# Ace of Spades");
        let files = OpenedFiles::default();

        files.add([song.clone(), dir.path().to_path_buf()]);

        assert_eq!(files.take(), vec![song.to_string_lossy().to_string()]);
        assert!(files.take().is_empty());
    }

    #[test]
    fn follows_a_link_to_the_file() {
        let dir = TestDir::new("opened-link");
        let song = dir.write("Ace of Spades.md", "# Ace of Spades");
        let link = dir.path().join("link.md");
        std::os::unix::fs::symlink(&song, &link).unwrap();
        let files = OpenedFiles::default();

        files.add([link]);

        assert_eq!(files.take(), vec![song.to_string_lossy().to_string()]);
    }
}
