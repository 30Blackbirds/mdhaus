//! A new folder with its first files, committed and ready to be sent to GitHub.

use crate::git_info::run_git;
use crate::published_folder::connect;
use serde::Deserialize;
use std::fs;
use std::path::{Component, Path, PathBuf};

#[derive(Deserialize)]
pub struct NewFile {
    path: String,
    content: String,
}

impl NewFile {
    #[cfg(test)]
    pub fn new(path: &str, content: &str) -> Self {
        Self {
            path: path.to_string(),
            content: content.to_string(),
        }
    }

    pub fn content(&self) -> &str {
        &self.content
    }

    /// Where the file goes. Fails for a path that leads out of the folder.
    pub fn path_in(&self, folder: &Path) -> Result<PathBuf, String> {
        let relative = Path::new(&self.path);
        let inside = relative
            .components()
            .all(|part| matches!(part, Component::Normal(_)));
        if !inside || self.path.is_empty() {
            return Err(format!("Not a path in the folder: {}", self.path));
        }
        Ok(folder.join(relative))
    }
}

/// Who the commits are from, when Git on this Mac does not know yet.
pub struct Identity {
    pub name: String,
    pub email: String,
}

/// Nothing may be there already, not even an empty folder or a broken link.
pub fn is_free(folder: &Path) -> bool {
    fs::symlink_metadata(folder).is_err()
}

/// Make the folder, write the files and commit them. Leaves nothing behind when it fails.
pub fn create(
    folder: &Path,
    remote_url: &str,
    files: &[NewFile],
    message: &str,
    identity: &Identity,
) -> Result<(), String> {
    if let Some(parent) = folder.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    // Fails when the folder exists, so only a folder made here is ever removed again.
    fs::create_dir(folder).map_err(|error| error.to_string())?;
    fill(folder, remote_url, files, message, identity).inspect_err(|_| {
        let _ = fs::remove_dir_all(folder);
    })
}

fn fill(
    folder: &Path,
    remote_url: &str,
    files: &[NewFile],
    message: &str,
    identity: &Identity,
) -> Result<(), String> {
    for file in files {
        write_file(folder, file)?;
    }
    run_git(folder, &["init", "-q", "-b", "main"])?;
    connect(folder, remote_url, "main")?;
    use_identity(folder, identity)?;
    run_git(folder, &["add", "--", "."])?;
    run_git(folder, &["commit", "-q", "-m", message])?;
    Ok(())
}

/// Tell Git who the commits are from, unless it knows already.
pub fn use_identity(folder: &Path, identity: &Identity) -> Result<(), String> {
    for (key, value) in [
        ("user.name", &identity.name),
        ("user.email", &identity.email),
    ] {
        if run_git(folder, &["config", key]).is_err() {
            run_git(folder, &["config", key, value])?;
        }
    }
    Ok(())
}

fn write_file(folder: &Path, file: &NewFile) -> Result<(), String> {
    let path = file.path_in(folder)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    fs::write(path, &file.content).map_err(|error| error.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::git_info::{get_workspace_git_info, git_push_workspace};
    use crate::test_dir::TestDir;

    fn file(path: &str) -> NewFile {
        NewFile::new(path, "# Riff\n")
    }

    fn create_in(folder: &Path, remote: &str, files: &[NewFile]) -> Result<(), String> {
        let identity = Identity {
            name: "ronjariff".to_string(),
            email: "ronjariff@example.com".to_string(),
        };
        create(folder, remote, files, "docs: first files", &identity)
    }

    #[test]
    fn commits_the_files_and_sends_them() {
        let dir = TestDir::new("new-repository");
        run_git(dir.path(), &["init", "-q", "--bare", "remote.git"]).unwrap();
        let remote = dir.path().join("remote.git");
        let folder = dir.path().join("made/docs");
        let files = [file("README.md"), file("guides/kom-i-gang.md")];
        create_in(&folder, &remote.to_string_lossy(), &files).unwrap();

        assert_eq!(run_git(&folder, &["status", "--porcelain"]).unwrap(), "");
        let info = get_workspace_git_info(&folder.to_string_lossy()).unwrap();
        assert_eq!(info.unwrap().branch, "main");

        git_push_workspace(&folder.to_string_lossy(), None).unwrap();
        let sent = run_git(&remote, &["ls-tree", "-r", "--name-only", "main"]).unwrap();
        assert_eq!(sent, "README.md\nguides/kom-i-gang.md");
    }

    #[test]
    fn leaves_a_folder_that_exists_alone() {
        let dir = TestDir::new("new-repository-taken");
        dir.write("docs/mine.md", "mine");
        let folder = dir.path().join("docs");
        assert!(!is_free(&folder));
        assert!(create_in(&folder, "unused", &[file("README.md")]).is_err());
        assert_eq!(fs::read_to_string(folder.join("mine.md")).unwrap(), "mine");
        assert!(!folder.join("README.md").exists());
    }

    #[test]
    fn writes_only_inside_the_folder_and_cleans_up() {
        let dir = TestDir::new("new-repository-outside");
        let folder = dir.path().join("docs");
        for path in ["../outside.md", "/tmp/outside.md", ""] {
            assert!(create_in(&folder, "unused", &[file("README.md"), file(path)]).is_err());
            assert!(is_free(&folder));
        }
        assert!(dir.names().is_empty());
    }
}
