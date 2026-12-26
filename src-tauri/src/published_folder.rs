//! A folder that is only on this Mac, made ready to be sent to a new repository on GitHub.

use crate::git_info::{
    commit_listed_files, git_output, repository_root_for_path, run_git, use_app_access,
};
use crate::new_repository::{use_identity, Identity};
use crate::temp_folder::TempFolder;
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};

/// GitHub refuses a push with a bigger file in it.
const MAX_FILE_BYTES: u64 = 100 * 1024 * 1024;
/// Made by Finder, and never meant for others.
const FINDER_FILE: &str = ".DS_Store";

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FilesToPublish {
    files: Vec<String>,
    /// Those GitHub would refuse.
    too_large: Vec<String>,
    /// Earlier versions are sent as well.
    has_history: bool,
}

enum LocalFolder {
    /// Not in Git yet.
    Plain,
    /// The root of a repository without a remote.
    Repository { branch: String },
}

fn local_folder(folder: &Path) -> Option<LocalFolder> {
    let folder = folder.canonicalize().ok().filter(|path| path.is_dir())?;
    let Some(root) = repository_root_for_path(&folder).ok()? else {
        // A broken or bare repository is not a plain folder.
        return fs::symlink_metadata(folder.join(".git"))
            .is_err()
            .then_some(LocalFolder::Plain);
    };
    let has_remote = !run_git(&folder, &["remote"]).ok()?.is_empty();
    // Publishing a part of a repository would send all of it.
    if has_remote || root.canonicalize().ok()? != folder {
        return None;
    }
    let branch = run_git(&folder, &["branch", "--show-current"]).ok()?;
    (!branch.is_empty()).then_some(LocalFolder::Repository { branch })
}

/// Is this a folder of its own that has no place outside this Mac?
pub fn can_publish(folder: &Path) -> bool {
    local_folder(folder).is_some()
}

/// The files that would be sent. Changes nothing in the folder.
pub fn files_to_publish(folder: &Path) -> Result<FilesToPublish, String> {
    let (files, has_history) = match local_folder(folder).ok_or("The folder is not only here.")? {
        LocalFolder::Plain => {
            // Git can only list with a repository, so use an empty one somewhere else.
            let empty = TempFolder::new("list")?;
            run_git(empty.path(), &["init", "-q", "--bare", "."])?;
            let git_dir = format!("--git-dir={}", empty.path().display());
            (list(folder, &[&git_dir, "--work-tree=."])?, false)
        }
        LocalFolder::Repository { .. } => (list(folder, &[])?, has_commits(folder)),
    };
    let too_large = files
        .iter()
        .filter(|file| {
            fs::symlink_metadata(folder.join(file)).is_ok_and(|info| info.len() > MAX_FILE_BYTES)
        })
        .cloned()
        .collect();
    Ok(FilesToPublish {
        files,
        too_large,
        has_history,
    })
}

fn has_commits(folder: &Path) -> bool {
    run_git(folder, &["rev-parse", "--verify", "-q", "HEAD"]).is_ok()
}

fn list(folder: &Path, options: &[&str]) -> Result<Vec<String>, String> {
    let exclude = format!("--exclude={FINDER_FILE}");
    let mut args = options.to_vec();
    args.extend(["ls-files", "-z", "--cached", "--others"]);
    args.extend(["--exclude-standard", &exclude]);
    let mut files: Vec<String> = git_output(folder, &args)?
        .split('\0')
        // A repository inside the folder is listed as a folder, and stays out.
        .filter(|file| !file.is_empty() && !file.ends_with('/'))
        .filter(|file| fs::symlink_metadata(folder.join(file)).is_ok_and(|info| !info.is_dir()))
        .map(str::to_string)
        .collect();
    files.sort();
    files.dedup();
    Ok(files)
}

/// Commit the files the user has seen, and connect the folder to its repository on GitHub.
/// A folder that was not in Git is left without it when this fails.
pub fn prepare(
    folder: &Path,
    remote_url: &str,
    files: &[String],
    message: &str,
    identity: &Identity,
) -> Result<(), String> {
    match local_folder(folder).ok_or("The folder is not only here.")? {
        LocalFolder::Plain => {
            let git_folder = folder.join(".git");
            run_git(folder, &["init", "-q", "-b", "main"])
                .and_then(|_| ignore_finder_files(&git_folder))
                .and_then(|()| commit(folder, files, message, identity))
                .and_then(|()| connect(folder, remote_url, "main"))
                .inspect_err(|_| {
                    // It was not there before, so everything in it is from here.
                    let _ = fs::remove_dir_all(&git_folder);
                })
        }
        LocalFolder::Repository { branch } => {
            commit(folder, files, message, identity)?;
            connect(folder, remote_url, &branch)
        }
    }
}

fn ignore_finder_files(git_folder: &Path) -> Result<(), String> {
    let info: PathBuf = git_folder.join("info");
    fs::create_dir_all(&info)
        .and_then(|()| fs::write(info.join("exclude"), format!("{FINDER_FILE}\n")))
        .map_err(|error| error.to_string())
}

fn commit(
    folder: &Path,
    files: &[String],
    message: &str,
    identity: &Identity,
) -> Result<(), String> {
    use_identity(folder, identity)?;
    commit_listed_files(folder, files, message)
}

/// Set where the branch is sent to and fetched from. The remote comes last: with it, the folder
/// counts as published.
pub fn connect(folder: &Path, remote_url: &str, branch: &str) -> Result<(), String> {
    let key = |name: &str| format!("branch.{branch}.{name}");
    use_app_access(folder)?;
    run_git(folder, &["config", &key("remote"), "origin"])?;
    let merge = format!("refs/heads/{branch}");
    run_git(folder, &["config", &key("merge"), &merge])?;
    run_git(folder, &["remote", "add", "origin", remote_url]).map(|_| ())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::git_info::{git_push_workspace, uses_app_access};
    use crate::test_dir::TestDir;

    fn identity() -> Identity {
        Identity {
            name: "ronjariff".to_string(),
            email: "ronjariff@example.com".to_string(),
        }
    }

    fn publish(dir: &TestDir, folder: &Path, files: &[String]) -> Result<PathBuf, String> {
        let remote = dir.path().join("remote.git");
        run_git(dir.path(), &["init", "-q", "--bare", "remote.git"])?;
        let url = remote.to_string_lossy();
        prepare(folder, &url, files, "docs: first files", &identity())?;
        git_push_workspace(&folder.to_string_lossy(), None)?;
        Ok(remote)
    }

    fn sent(remote: &Path, branch: &str) -> String {
        let args = ["-c", "core.quotePath=false", "ls-tree", "-r", "--name-only"];
        run_git(remote, &[&args[..], &[branch]].concat()).unwrap()
    }

    #[test]
    fn sends_a_plain_folder_with_the_files_that_were_shown() {
        let dir = TestDir::new("publish-plain");
        for file in ["README.md", "udstyr/forstærkere.md", "[a] *.md"] {
            dir.write(&format!("riff/{file}"), "# Riff");
        }
        dir.write("riff/.gitignore", "secret.md\n");
        dir.write("riff/secret.md", "hush");
        dir.write("riff/.DS_Store", "");
        dir.write("riff/udstyr/.DS_Store", "");
        dir.write("riff/other/notes.md", "");
        let folder = dir.path().join("riff");
        run_git(&folder.join("other"), &["init", "-q"]).unwrap();

        assert!(can_publish(&folder));
        let listed = files_to_publish(&folder).unwrap();
        assert_eq!(
            listed.files,
            [
                ".gitignore",
                "README.md",
                "[a] *.md",
                "udstyr/forstærkere.md"
            ]
        );
        assert!(listed.too_large.is_empty() && !listed.has_history);
        assert!(!folder.join(".git").exists());

        // Came after the list was shown, so it waits for the next commit.
        dir.write("riff/later.md", "# Later");
        let remote = publish(&dir, &folder, &listed.files).unwrap();
        assert_eq!(sent(&remote, "main"), listed.files.join("\n"));
        let status = run_git(&folder, &["status", "--porcelain"]).unwrap();
        assert_eq!(status, "?? later.md\n?? other/");
        assert!(uses_app_access(&folder.to_string_lossy()));
        assert!(!can_publish(&folder));
    }

    #[test]
    fn sends_a_repository_with_its_history_and_branch() {
        let dir = TestDir::new("publish-history");
        let old = dir.write("riff/old.md", "# Old");
        dir.write("riff/README.md", "# Riff");
        let folder = dir.path().join("riff");
        run_git(&folder, &["init", "-q", "-b", "noter"]).unwrap();
        use_identity(&folder, &identity()).unwrap();
        commit_listed_files(&folder, &["old.md".into(), "README.md".into()], "first").unwrap();
        fs::remove_file(old).unwrap();
        dir.write("riff/README.md", "# Riff\n\nLouder");

        let listed = files_to_publish(&folder).unwrap();
        assert_eq!(listed.files, ["README.md"]);
        assert!(listed.has_history);
        let remote = publish(&dir, &folder, &listed.files).unwrap();
        assert_eq!(sent(&remote, "noter"), "README.md");
        assert_eq!(run_git(&folder, &["status", "--porcelain"]).unwrap(), "");
        let log = run_git(&remote, &["log", "--format=%s", "noter"]).unwrap();
        assert_eq!(log, "docs: first files\nfirst");
    }

    #[test]
    fn sends_a_repository_where_all_is_committed() {
        let dir = TestDir::new("publish-clean");
        dir.write("riff/README.md", "# Riff");
        let folder = dir.path().join("riff");
        run_git(&folder, &["init", "-q", "-b", "main"]).unwrap();
        use_identity(&folder, &identity()).unwrap();
        let files = ["README.md".to_string()];
        commit_listed_files(&folder, &files, "first").unwrap();
        let remote = publish(&dir, &folder, &files).unwrap();
        let log = run_git(&remote, &["log", "--format=%s", "main"]).unwrap();
        assert_eq!(log, "first");
    }

    #[test]
    fn leaves_the_folder_as_it_was_when_it_fails() {
        let dir = TestDir::new("publish-fails");
        dir.write("riff/README.md", "# Riff");
        let folder = dir.path().join("riff");
        let gone = ["README.md".to_string(), "gone.md".to_string()];
        assert!(publish(&dir, &folder, &gone).is_err());
        assert!(!folder.join(".git").exists());
        assert!(folder.join("README.md").exists());
        assert!(can_publish(&folder));
    }

    #[test]
    fn publishes_only_a_folder_of_its_own() {
        let dir = TestDir::new("publish-not");
        dir.write("riff/album/regn.md", "# Regn");
        let folder = dir.path().join("riff");
        run_git(&folder, &["init", "-q", "-b", "main"]).unwrap();
        assert!(can_publish(&folder));
        assert!(!can_publish(&folder.join("album")));
        assert!(!can_publish(&dir.path().join("missing")));
        run_git(&folder, &["remote", "add", "backup", "/tmp/x.git"]).unwrap();
        assert!(!can_publish(&folder));
        assert!(files_to_publish(&folder).is_err());
    }

    #[test]
    fn names_the_files_github_would_refuse() {
        let dir = TestDir::new("publish-large");
        dir.write("riff/README.md", "# Riff");
        let film = fs::File::create(dir.path().join("riff/film.mov")).unwrap();
        film.set_len(MAX_FILE_BYTES + 1).unwrap();
        let listed = files_to_publish(&dir.path().join("riff")).unwrap();
        assert_eq!(listed.too_large, ["film.mov"]);
    }
}
