//! Signing in to GitHub from the app: a code in the browser, tokens in the keychain, no server.

mod api;
mod login;
#[cfg(test)]
mod mock_server;
mod token_store;

use crate::cloned_repository::{self, LocalRepositories};
use crate::git_info::uses_app_access;
use crate::new_repository::{self, Identity, NewFile};
use crate::published_folder::{self, FilesToPublish};
use api::{Account, Api, CreateReply, NewRepository, User};
use login::{Login, LoginResult};
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use token_store::{Keychain, TokenStore};

/// Public by design: it names the app, and signing in with a code needs no secret.
const CLIENT_ID: &str = "Iv23liUFKLyxZuwBmh0b";

/// What the app keeps while it runs. Tokens never leave this module.
#[derive(Clone)]
pub struct GitHub(Arc<Login>);

impl GitHub {
    pub fn new() -> Self {
        let store: Box<dyn TokenStore> = Box::new(Keychain {
            service: "open mdHaus",
        });
        Self(Arc::new(Login::new(Api::github(CLIENT_ID), store)))
    }

    /// Network calls and the wait for approval must not hold up the window.
    async fn run<T: Send + 'static>(
        &self,
        work: impl FnOnce(&Login) -> Result<T, String> + Send + 'static,
    ) -> Result<T, String> {
        let login = self.0.clone();
        tauri::async_runtime::spawn_blocking(move || work(&login))
            .await
            .map_err(|error| error.to_string())?
    }

    /// Pull or push. Repositories made by mdHaus use its access, others the Git on this Mac.
    pub async fn sync(
        &self,
        workspace_path: String,
        action: fn(&str, Option<&str>) -> Result<String, String>,
    ) -> Result<String, String> {
        self.run(move |login| {
            let token = match uses_app_access(&workspace_path) {
                true => login.access_token()?,
                false => None,
            };
            action(&workspace_path, token.as_deref())
        })
        .await
    }
}

/// The signed-in user, and how much of their GitHub the app can reach.
#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GitHubAccount {
    login: String,
    repository_count: u64,
}

/// Ask GitHub for a code the user can type in the browser.
#[tauri::command]
pub async fn github_start_login(github: tauri::State<'_, GitHub>) -> Result<String, String> {
    github.run(|login| login.start()).await
}

/// Wait until the code is approved, refused, expired or cancelled.
#[tauri::command]
pub async fn github_wait_for_login(
    github: tauri::State<'_, GitHub>,
) -> Result<LoginResult, String> {
    github.run(|login| login.wait()).await
}

#[tauri::command]
pub fn github_cancel_login(github: tauri::State<'_, GitHub>) {
    github.0.cancel();
}

/// The signed-in account, or nothing when the access is gone.
#[tauri::command]
pub async fn github_account(
    github: tauri::State<'_, GitHub>,
) -> Result<Option<GitHubAccount>, String> {
    github.run(|login| login.account()).await
}

/// Remove the access from this Mac.
#[tauri::command]
pub async fn github_disconnect(github: tauri::State<'_, GitHub>) -> Result<(), String> {
    github.run(|login| login.disconnect()).await
}

/// The accounts mdHaus may create repositories in, or nothing when the access is gone.
#[tauri::command]
pub async fn github_accounts(
    github: tauri::State<'_, GitHub>,
) -> Result<Option<Vec<Account>>, String> {
    github.run(|login| login.accounts()).await
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(tag = "status", rename_all = "camelCase")]
pub enum CreateResult {
    /// `owner/name`, as GitHub wrote it.
    Created {
        repository: String,
    },
    NameTaken,
    NoAccess,
    FolderTaken,
}

/// Create an empty repository on GitHub. With `new_folder`, only once it is known that the folder can
/// be made here.
#[tauri::command]
pub async fn github_create_repository(
    github: tauri::State<'_, GitHub>,
    organization: Option<String>,
    name: String,
    private: bool,
    new_folder: Option<PathBuf>,
) -> Result<CreateResult, String> {
    github
        .run(move |login| {
            if new_folder.is_some_and(|folder| !new_repository::is_free(&folder)) {
                return Ok(CreateResult::FolderTaken);
            }
            let repository = NewRepository {
                name: &name,
                private,
            };
            let reply = login.create_repository(organization.as_deref(), &repository)?;
            Ok(match reply {
                CreateReply::Created(repository) => CreateResult::Created { repository },
                CreateReply::NameTaken => CreateResult::NameTaken,
                CreateReply::NoAccess => CreateResult::NoAccess,
            })
        })
        .await
}

/// Make the folder for a new repository and commit its first files.
#[tauri::command]
pub async fn github_start_repository(
    github: tauri::State<'_, GitHub>,
    repository: String,
    folder: String,
    files: Vec<NewFile>,
    message: String,
) -> Result<(), String> {
    github
        .run(move |login| {
            let identity = Identity::from(login.user()?);
            let remote_url = remote_url(&repository);
            new_repository::create(Path::new(&folder), &remote_url, &files, &message, &identity)
        })
        .await
}

/// Is the folder only on this Mac, so it can be published?
#[tauri::command]
pub async fn can_publish_folder(
    github: tauri::State<'_, GitHub>,
    folder: PathBuf,
) -> Result<bool, String> {
    github
        .run(move |_| Ok(published_folder::can_publish(&folder)))
        .await
}

#[tauri::command]
pub async fn files_to_publish(
    github: tauri::State<'_, GitHub>,
    folder: PathBuf,
) -> Result<FilesToPublish, String> {
    github
        .run(move |_| published_folder::files_to_publish(&folder))
        .await
}

/// Commit the files in a folder and connect it to its new repository. Sending them comes after.
#[tauri::command]
pub async fn github_publish_folder(
    github: tauri::State<'_, GitHub>,
    repository: String,
    folder: PathBuf,
    files: Vec<String>,
    message: String,
) -> Result<(), String> {
    github
        .run(move |login| {
            let identity = Identity::from(login.user()?);
            let remote_url = remote_url(&repository);
            published_folder::prepare(&folder, &remote_url, &files, &message, &identity)
        })
        .await
}

fn remote_url(repository: &str) -> String {
    format!("https://github.com/{repository}.git")
}

impl From<User> for Identity {
    fn from(user: User) -> Self {
        Self {
            email: format!("{}+{}@users.noreply.github.com", user.id, user.login),
            name: user.login,
        }
    }
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RepositoryChoice {
    /// `owner/name`
    name: String,
    private: bool,
    pushed_at: Option<String>,
    /// Where it is, when it is on this Mac already.
    folder: Option<PathBuf>,
}

/// The repositories mdHaus may use, or nothing when the access is gone. Those in `folders`, or
/// already in `parent`, come with their place on this Mac.
#[tauri::command]
pub async fn github_repositories(
    github: tauri::State<'_, GitHub>,
    folders: Vec<String>,
    parent: PathBuf,
) -> Result<Option<Vec<RepositoryChoice>>, String> {
    github
        .run(move |login| {
            let Some(repositories) = login.repositories()? else {
                return Ok(None);
            };
            let local = LocalRepositories::in_folders(&folders);
            let choices = repositories.into_iter().map(|repository| RepositoryChoice {
                folder: local.folder_of(&repository.full_name, &parent),
                name: repository.full_name,
                private: repository.private,
                pushed_at: repository.pushed_at,
            });
            Ok(Some(choices.collect()))
        })
        .await
}

/// Get a repository from GitHub. False when there is something in the way of its folder.
#[tauri::command]
pub async fn github_clone_repository(
    github: tauri::State<'_, GitHub>,
    repository: String,
    folder: PathBuf,
) -> Result<bool, String> {
    github
        .run(move |login| {
            if !new_repository::is_free(&folder) {
                return Ok(false);
            }
            let identity = Identity::from(login.user()?);
            let token = login.access_token()?;
            cloned_repository::clone(
                &remote_url(&repository),
                &folder,
                token.as_deref(),
                &identity,
            )
            .map(|()| true)
        })
        .await
}
