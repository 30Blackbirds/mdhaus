//! A repository from GitHub in a folder on this Mac.

use crate::git_info::{
    clone_repository, github_repository, repository_root_for_path, use_app_access,
};
use crate::new_repository::{use_identity, Identity};
use std::fs;
use std::path::{Path, PathBuf};

/// Get the repository into a folder that does not exist yet. Leaves nothing behind when it fails.
pub fn clone(
    remote_url: &str,
    folder: &Path,
    token: Option<&str>,
    identity: &Identity,
) -> Result<(), String> {
    let parent = folder
        .parent()
        .ok_or_else(|| "The folder has no parent.".to_string())?;
    fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    // Fails when the folder exists, so only a folder made here is ever removed again.
    fs::create_dir(folder).map_err(|error| error.to_string())?;
    clone_repository(remote_url, folder, token)
        .and_then(|()| use_app_access(folder))
        .and_then(|()| use_identity(folder, identity))
        .inspect_err(|_| {
            let _ = fs::remove_dir_all(folder);
        })
}

/// The repositories in some folders, to tell which ones are on this Mac already.
pub struct LocalRepositories(Vec<(String, PathBuf)>);

impl LocalRepositories {
    pub fn in_folders(folders: &[String]) -> Self {
        let roots = folders
            .iter()
            .filter_map(|folder| repository_root_for_path(Path::new(folder)).ok().flatten());
        Self(
            roots
                .filter_map(|root| Some((github_repository(&root)?, root)))
                .collect(),
        )
    }

    /// Where `owner/name` is: in one of the folders, or where mdHaus would put it.
    pub fn folder_of(&self, repository: &str, parent: &Path) -> Option<PathBuf> {
        let is_it = |name: &str| name.eq_ignore_ascii_case(repository);
        if let Some((_, root)) = self.0.iter().find(|(name, _)| is_it(name)) {
            return Some(root.clone());
        }
        let folder = parent.join(repository.rsplit('/').next()?);
        // Only a repository of its own, not a folder inside another one.
        let is_repository = folder.join(".git").exists();
        (is_repository && github_repository(&folder).is_some_and(|name| is_it(&name)))
            .then_some(folder)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::git_info::{git_push_workspace, run_git, uses_app_access};
    use crate::test_dir::TestDir;

    fn identity() -> Identity {
        Identity {
            name: "ronjariff".to_string(),
            email: "ronjariff@example.com".to_string(),
        }
    }

    fn repository(dir: &TestDir, name: &str, remote: &str) -> PathBuf {
        run_git(dir.path(), &["init", "-q", "-b", "main", name]).unwrap();
        let folder = dir.path().join(name);
        run_git(&folder, &["remote", "add", "origin", remote]).unwrap();
        folder
    }

    #[test]
    fn gets_the_files_and_can_send_changes_back() {
        let dir = TestDir::new("clone");
        run_git(
            dir.path(),
            &["init", "-q", "--bare", "-b", "main", "remote.git"],
        )
        .unwrap();
        let remote = dir.path().join("remote.git");
        let source = repository(&dir, "source", &remote.to_string_lossy());
        use_identity(&source, &identity()).unwrap();
        dir.write("source/README.md", "# Riff\n");
        run_git(&source, &["add", "--", "."]).unwrap();
        run_git(&source, &["commit", "-q", "-m", "first"]).unwrap();
        run_git(&source, &["push", "-q", "origin", "main"]).unwrap();

        let folder = dir.path().join("made/riff-arkivet");
        clone(
            &remote.to_string_lossy(),
            &folder,
            Some("secret"),
            &identity(),
        )
        .unwrap();
        assert!(folder.join("README.md").exists());
        assert!(uses_app_access(&folder.to_string_lossy()));
        let config = fs::read_to_string(folder.join(".git/config")).unwrap();
        assert!(!config.contains("secret") && !config.contains("credential"));

        dir.write("made/riff-arkivet/README.md", "# Riff\n\nLouder\n");
        run_git(&folder, &["commit", "-q", "-a", "-m", "louder"]).unwrap();
        git_push_workspace(&folder.to_string_lossy(), None).unwrap();
        assert_eq!(
            run_git(&remote, &["log", "-1", "--format=%s", "main"]).unwrap(),
            "louder"
        );
    }

    #[test]
    fn leaves_other_folders_alone_and_cleans_up_its_own() {
        let dir = TestDir::new("clone-fails");
        dir.write("mine/notes.md", "mine");
        let missing = dir.path().join("missing.git");
        let try_clone = |name: &str| {
            clone(
                &missing.to_string_lossy(),
                &dir.path().join(name),
                None,
                &identity(),
            )
        };
        assert!(try_clone("mine").is_err());
        assert!(dir.path().join("mine/notes.md").exists());
        assert!(try_clone("new").is_err());
        assert!(!dir.path().join("new").exists());
    }

    #[test]
    fn finds_the_repositories_that_are_here_already() {
        let dir = TestDir::new("clone-here");
        let known = repository(
            &dir,
            "elsewhere",
            "git@github.com:ronjariff/Riff-Arkivet.git",
        );
        dir.write("elsewhere/album/regn.md", "# Regn");
        repository(&dir, "turne", "https://github.com/ronjariff/turne.git");
        repository(&dir, "noter", "https://github.com/someone-else/noter.git");

        let recent = [
            known.join("album").to_string_lossy().into_owned(),
            dir.path().join("gone").to_string_lossy().into_owned(),
        ];
        let local = LocalRepositories::in_folders(&recent);
        let folder_of = |name: &str| {
            local
                .folder_of(name, dir.path())
                .map(|folder| folder.canonicalize().unwrap())
        };
        assert_eq!(
            folder_of("ronjariff/riff-arkivet"),
            Some(known.canonicalize().unwrap())
        );
        let tour = dir.path().join("turne").canonicalize().unwrap();
        assert_eq!(folder_of("ronjariff/turne"), Some(tour));
        assert_eq!(folder_of("ronjariff/noter"), None);
        assert_eq!(folder_of("ronjariff/ukendt"), None);
    }
}
