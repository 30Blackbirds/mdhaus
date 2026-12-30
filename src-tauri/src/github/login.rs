use super::api::{
    now, Account, Api, ApiError, CreateReply, DeviceCode, ListedRepository, NewRepository,
    TokenReply, User,
};
use super::token_store::{TokenStore, Tokens};
use super::GitHubAccount;
use serde::Serialize;
use std::sync::{Condvar, Mutex, MutexGuard, PoisonError};
use std::time::{Duration, Instant};

/// Renew a little early, so a token does not run out during a call.
const RENEW_BEFORE: u64 = 60;

#[derive(Debug, PartialEq, Serialize)]
#[serde(tag = "status", rename_all = "camelCase")]
pub enum LoginResult {
    Connected { login: String },
    Expired,
    Denied,
    Cancelled,
}

pub struct Login {
    api: Api,
    store: Box<dyn TokenStore>,
    /// The code being waited for. Taking it away cancels the wait.
    pending: Mutex<Option<DeviceCode>>,
    changed: Condvar,
    /// Held while tokens are read and renewed: a refresh token works only once.
    tokens: Mutex<()>,
    /// One second, except in tests.
    second: Duration,
}

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(PoisonError::into_inner)
}

fn message(error: ApiError) -> String {
    match error {
        ApiError::SignedOut => "GitHub did not accept the sign-in.".to_string(),
        ApiError::Other(text) => text,
    }
}

impl Login {
    pub fn new(api: Api, store: Box<dyn TokenStore>) -> Self {
        Self {
            api,
            store,
            pending: Mutex::new(None),
            changed: Condvar::new(),
            tokens: Mutex::new(()),
            second: Duration::from_secs(1),
        }
    }

    pub fn start(&self) -> Result<String, String> {
        self.cancel();
        let code = self.api.device_code().map_err(message)?;
        let user_code = code.user_code.clone();
        *lock(&self.pending) = Some(code);
        Ok(user_code)
    }

    pub fn cancel(&self) {
        *lock(&self.pending) = None;
        self.changed.notify_all();
    }

    /// Pause between two questions. False when the code was cancelled or replaced meanwhile.
    fn pause(&self, seconds: u64, device_code: &str) -> bool {
        let is_current = |pending: &Option<DeviceCode>| {
            pending
                .as_ref()
                .is_some_and(|code| code.device_code == device_code)
        };
        let (pending, _) = self
            .changed
            .wait_timeout_while(
                lock(&self.pending),
                self.second * u32::try_from(seconds).unwrap_or(u32::MAX),
                |pending| is_current(pending),
            )
            .unwrap_or_else(PoisonError::into_inner);
        is_current(&pending)
    }

    pub fn wait(&self) -> Result<LoginResult, String> {
        let Some(code) = lock(&self.pending).clone() else {
            return Ok(LoginResult::Cancelled);
        };
        let started = Instant::now();
        let lifetime = self.second * u32::try_from(code.expires_in).unwrap_or(u32::MAX);
        let mut interval = code.interval;

        let result = loop {
            if !self.pause(interval, &code.device_code) {
                return Ok(LoginResult::Cancelled);
            }
            if started.elapsed() >= lifetime {
                break Ok(LoginResult::Expired);
            }
            match self.api.exchange(&code.device_code) {
                Ok(TokenReply::Tokens(tokens)) => {
                    // Cancelled while GitHub answered: do not sign in behind the user's back.
                    if !self.pause(0, &code.device_code) {
                        return Ok(LoginResult::Cancelled);
                    }
                    break self.finish(&tokens);
                }
                Ok(TokenReply::Refused {
                    error,
                    description,
                    interval: wanted,
                }) => match error.as_str() {
                    "authorization_pending" => {}
                    "slow_down" => interval = wanted.unwrap_or(interval + 5),
                    "expired_token" => break Ok(LoginResult::Expired),
                    "access_denied" => break Ok(LoginResult::Denied),
                    _ if description.is_empty() => break Err(format!("GitHub answered {error}.")),
                    _ => break Err(description),
                },
                // The network may be away for a moment; the code still works when it is back.
                Err(_) => {}
            }
        };
        self.cancel();
        result
    }

    fn finish(&self, tokens: &Tokens) -> Result<LoginResult, String> {
        let User { login, .. } = self.api.user(&tokens.access_token).map_err(message)?;
        let _guard = lock(&self.tokens);
        self.store.save(tokens)?;
        Ok(LoginResult::Connected { login })
    }

    /// A token that works now, renewed when it has run out. Nothing when not signed in.
    pub fn access_token(&self) -> Result<Option<String>, String> {
        let _guard = lock(&self.tokens);
        let Some(tokens) = self.store.load()? else {
            return Ok(None);
        };
        if tokens
            .expires_at
            .is_none_or(|expires_at| expires_at > now() + RENEW_BEFORE)
        {
            return Ok(Some(tokens.access_token));
        }

        let reply = match &tokens.refresh_token {
            Some(refresh_token) => self.api.refresh(refresh_token).map_err(message)?,
            None => return self.store.clear().map(|()| None),
        };
        match reply {
            TokenReply::Tokens(renewed) => {
                self.store.save(&renewed)?;
                Ok(Some(renewed.access_token))
            }
            TokenReply::Refused { error, .. } if error == "bad_refresh_token" => {
                self.store.clear().map(|()| None)
            }
            TokenReply::Refused {
                error, description, ..
            } => Err(format!("GitHub answered {error}. {description}")),
        }
    }

    pub fn account(&self) -> Result<Option<GitHubAccount>, String> {
        self.ask(|token| {
            Ok(GitHubAccount {
                login: self.api.user(token)?.login,
                repository_count: self.api.repository_count(token)?,
            })
        })
    }

    /// The accounts that have let the app in, or nothing when not signed in.
    pub fn accounts(&self) -> Result<Option<Vec<Account>>, String> {
        self.ask(|token| self.api.accounts(token))
    }

    /// The repositories that the app was let into, or nothing when not signed in.
    pub fn repositories(&self) -> Result<Option<Vec<ListedRepository>>, String> {
        self.ask(|token| self.api.repositories(token))
    }

    /// Ask GitHub something as the user, and sign out when it does not know the token any more.
    fn ask<T>(
        &self,
        question: impl FnOnce(&str) -> Result<T, ApiError>,
    ) -> Result<Option<T>, String> {
        let Some(token) = self.access_token()? else {
            return Ok(None);
        };
        match question(&token) {
            Ok(answer) => Ok(Some(answer)),
            // The user removed the app on GitHub.
            Err(ApiError::SignedOut) => self.disconnect().map(|()| None),
            Err(error) => Err(message(error)),
        }
    }

    fn required_token(&self) -> Result<String, String> {
        self.access_token()?
            .ok_or_else(|| message(ApiError::SignedOut))
    }

    pub fn create_repository(
        &self,
        organization: Option<&str>,
        repository: &NewRepository,
    ) -> Result<CreateReply, String> {
        self.api
            .create_repository(&self.required_token()?, organization, repository)
            .map_err(message)
    }

    pub fn user(&self) -> Result<User, String> {
        self.api.user(&self.required_token()?).map_err(message)
    }

    pub fn disconnect(&self) -> Result<(), String> {
        let _guard = lock(&self.tokens);
        self.store.clear()
    }
}

#[cfg(test)]
mod tests {
    use super::super::mock_server::MockServer;
    use super::*;
    use std::sync::Arc;

    #[derive(Clone, Default)]
    struct Memory(Arc<Mutex<Option<Tokens>>>);

    impl TokenStore for Memory {
        fn load(&self) -> Result<Option<Tokens>, String> {
            Ok(lock(&self.0).clone())
        }
        fn save(&self, tokens: &Tokens) -> Result<(), String> {
            *lock(&self.0) = Some(tokens.clone());
            Ok(())
        }
        fn clear(&self) -> Result<(), String> {
            *lock(&self.0) = None;
            Ok(())
        }
    }

    impl Memory {
        fn signed_in(expires_at: u64) -> Self {
            Self(Arc::new(Mutex::new(Some(Tokens {
                access_token: "old".to_string(),
                expires_at: Some(expires_at),
                refresh_token: Some("renew".to_string()),
            }))))
        }

        pub fn access_token(&self) -> Option<String> {
            lock(&self.0)
                .as_ref()
                .map(|tokens| tokens.access_token.clone())
        }
    }

    const CODE: &str =
        r#"{"device_code":"device","user_code":"WDJB-MJHT","expires_in":900,"interval":5}"#;
    const PENDING: &str = r#"{"error":"authorization_pending"}"#;
    const TOKENS: &str = r#"{"access_token":"new","expires_in":28800,"refresh_token":"next"}"#;
    const USER: &str = r#"{"login":"ronjariff","id":7}"#;
    const INSTALLATIONS: &str = r#"{"installations":[
        {"id":1,"account":{"login":"ronjariff","type":"User"}},
        {"id":2,"account":{"login":"feedback-nat","type":"Organization"}}]}"#;

    fn login(server: &MockServer, store: &Memory) -> Login {
        let api = Api::new("client", server.url(), server.url(), false);
        let mut login = Login::new(api, Box::new(store.clone()));
        login.second = Duration::from_millis(1);
        login
    }

    #[test]
    fn signs_in_when_the_code_is_approved() {
        let server = MockServer::new(&[
            (200, CODE),
            (200, PENDING),
            (200, r#"{"error":"slow_down","interval":10}"#),
            (200, TOKENS),
            (200, USER),
        ]);
        let store = Memory::default();
        let login = login(&server, &store);

        assert_eq!(login.start().unwrap(), "WDJB-MJHT");
        let connected = LoginResult::Connected {
            login: "ronjariff".to_string(),
        };
        assert_eq!(login.wait().unwrap(), connected);
        assert_eq!(store.access_token().as_deref(), Some("new"));

        let requests = server.requests();
        assert!(requests[0].starts_with("POST /login/device/code"));
        assert!(requests[0].contains("client_id=client"));
        assert!(requests[1].contains("device_code=device"));
        assert!(requests[4]
            .to_lowercase()
            .contains("authorization: bearer new"));
    }

    #[test]
    fn tells_why_a_code_did_not_work() {
        for (error, expected) in [
            ("expired_token", LoginResult::Expired),
            ("access_denied", LoginResult::Denied),
        ] {
            let answer = format!(r#"{{"error":"{error}"}}"#);
            let server = MockServer::new(&[(200, CODE), (200, &answer)]);
            let store = Memory::default();
            let login = login(&server, &store);
            login.start().unwrap();
            assert_eq!(login.wait().unwrap(), expected);
            assert_eq!(store.access_token(), None);
        }
    }

    #[test]
    fn keeps_waiting_when_the_network_is_away() {
        let server = MockServer::new(&[(200, CODE), (502, ""), (200, TOKENS), (200, USER)]);
        let login = login(&server, &Memory::default());
        login.start().unwrap();
        assert!(matches!(
            login.wait().unwrap(),
            LoginResult::Connected { .. }
        ));
    }

    #[test]
    fn stops_at_once_when_cancelled() {
        let server = MockServer::new(&[(200, CODE)]);
        let mut login = login(&server, &Memory::default());
        login.second = Duration::from_secs(1);
        login.start().unwrap();
        let started = Instant::now();
        std::thread::scope(|scope| {
            let waiting = scope.spawn(|| login.wait().unwrap());
            std::thread::sleep(Duration::from_millis(50));
            login.cancel();
            assert_eq!(waiting.join().unwrap(), LoginResult::Cancelled);
        });
        assert!(started.elapsed() < Duration::from_secs(2));
        assert_eq!(server.requests().len(), 1);
    }

    #[test]
    fn counts_the_repositories_of_every_installation() {
        let server = MockServer::new(&[
            (200, USER),
            (200, INSTALLATIONS),
            (200, r#"{"total_count":3,"repositories":[]}"#),
            (200, r#"{"total_count":1,"repositories":[]}"#),
        ]);
        let store = Memory::signed_in(now() + 3600);
        let account = login(&server, &store).account().unwrap().unwrap();
        assert_eq!(account.login, "ronjariff");
        assert_eq!(account.repository_count, 4);
    }

    #[test]
    fn lists_the_accounts_that_let_the_app_in() {
        let server = MockServer::new(&[(200, INSTALLATIONS)]);
        let accounts = login(&server, &Memory::signed_in(now() + 3600)).accounts();
        assert_eq!(
            serde_json::to_string(&accounts.unwrap()).unwrap(),
            r#"[{"login":"ronjariff","kind":"User"},{"login":"feedback-nat","kind":"Organization"}]"#
        );
    }

    #[test]
    fn lists_every_repository_with_the_latest_first() {
        let page = |names: std::ops::Range<usize>, pushed_at: &str| {
            let repositories: Vec<String> = names
                .map(|id| {
                    format!(r#"{{"full_name":"o/r{id}","private":true,"pushed_at":"{pushed_at}"}}"#)
                })
                .collect();
            format!(
                r#"{{"total_count":0,"repositories":[{}]}}"#,
                repositories.join(",")
            )
        };
        let server = MockServer::new(&[
            (200, INSTALLATIONS),
            (200, &page(0..100, "2026-01-01T00:00:00Z")),
            (200, &page(100..101, "2026-02-01T00:00:00Z")),
            (200, &page(101..102, "2026-03-01T00:00:00Z")),
        ]);
        let login = login(&server, &Memory::signed_in(now() + 3600));
        let found = login.repositories().unwrap().unwrap();
        assert_eq!(found.len(), 102);
        assert_eq!(found[0].full_name, "o/r101");
        assert_eq!(found[1].full_name, "o/r100");
        let requests = server.requests();
        assert!(
            requests[2].starts_with("GET /user/installations/1/repositories?per_page=100&page=2 ")
        );
        assert!(
            requests[3].starts_with("GET /user/installations/2/repositories?per_page=100&page=1 ")
        );
    }

    #[test]
    fn creates_a_repository_for_the_user_or_an_organization() {
        for (organization, path) in [
            (None, "POST /user/repos "),
            (Some("feedback-nat"), "POST /orgs/feedback-nat/repos "),
        ] {
            let server = MockServer::new(&[(201, r#"{"full_name":"owner/docs"}"#)]);
            let repository = NewRepository {
                name: "docs",
                private: true,
            };
            let reply = login(&server, &Memory::signed_in(now() + 3600))
                .create_repository(organization, &repository);
            assert_eq!(
                reply.unwrap(),
                CreateReply::Created("owner/docs".to_string())
            );
            let request = &server.requests()[0];
            assert!(request.starts_with(path), "{request}");
            assert!(request.ends_with(r#"{"name":"docs","private":true}"#));
        }
    }

    #[test]
    fn tells_why_a_repository_was_not_created() {
        let create = |status, body: &str| {
            let server = MockServer::new(&[(status, body)]);
            let repository = NewRepository {
                name: "docs",
                private: false,
            };
            login(&server, &Memory::signed_in(now() + 3600)).create_repository(None, &repository)
        };
        let taken = r#"{"message":"Repository creation failed.","errors":
            [{"field":"name","message":"name already exists on this account"}]}"#;
        assert_eq!(create(422, taken).unwrap(), CreateReply::NameTaken);
        assert_eq!(create(403, "{}").unwrap(), CreateReply::NoAccess);
        let other = r#"{"message":"Failed.","errors":[{"message":"Too many."}]}"#;
        assert!(create(422, other)
            .unwrap_err()
            .ends_with("Failed. Too many."));
        assert!(create(500, "").is_err());
    }

    #[test]
    fn renews_a_token_that_has_run_out() {
        let server = MockServer::new(&[(200, TOKENS)]);
        let store = Memory::signed_in(now());
        let token = login(&server, &store).access_token().unwrap();
        assert_eq!(token.as_deref(), Some("new"));
        assert_eq!(store.access_token(), token);
        assert!(server.requests()[0].contains("refresh_token=renew"));
    }

    #[test]
    fn forgets_an_access_github_no_longer_accepts() {
        let refused = MockServer::new(&[(200, r#"{"error":"bad_refresh_token"}"#)]);
        let removed = MockServer::new(&[(401, "{}")]);
        for (server, expires_at) in [(refused, now()), (removed, now() + 3600)] {
            let store = Memory::signed_in(expires_at);
            assert_eq!(login(&server, &store).account().unwrap(), None);
            assert_eq!(store.access_token(), None);
        }
    }

    #[test]
    fn keeps_the_access_when_github_is_down() {
        let server = MockServer::new(&[(503, "")]);
        let store = Memory::signed_in(now());
        assert!(login(&server, &store).account().is_err());
        assert_eq!(store.access_token().as_deref(), Some("old"));
    }

    #[test]
    fn disconnecting_removes_the_access() {
        let server = MockServer::new(&[]);
        let store = Memory::signed_in(now() + 3600);
        let login = login(&server, &store);
        login.disconnect().unwrap();
        assert_eq!(login.account().unwrap(), None);
        assert!(server.requests().is_empty());
    }
}
