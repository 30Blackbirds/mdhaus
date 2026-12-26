//! Signing in to GitHub from the app: a code in the browser, tokens in the keychain, no server.

mod api;
mod login;
#[cfg(test)]
mod mock_server;
mod token_store;

use api::Api;
use login::{Login, LoginResult};
use serde::Serialize;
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
