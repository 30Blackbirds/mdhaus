use super::token_store::Tokens;
use serde::de::DeserializeOwned;
use serde::Deserialize;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use ureq::Agent;

const TIMEOUT: Duration = Duration::from_secs(20);

/// The few GitHub addresses the app talks to.
pub struct Api {
    client_id: String,
    web: String,
    rest: String,
    agent: Agent,
}

#[derive(Debug, PartialEq)]
pub enum ApiError {
    /// GitHub does not accept the token any more.
    SignedOut,
    Other(String),
}

impl From<ureq::Error> for ApiError {
    fn from(error: ureq::Error) -> Self {
        Self::Other(error.to_string())
    }
}

#[derive(Clone, Deserialize)]
pub struct DeviceCode {
    pub device_code: String,
    pub user_code: String,
    pub expires_in: u64,
    pub interval: u64,
}

/// GitHub answers 200 with an `error` until the user has approved.
#[derive(Default, Deserialize)]
#[serde(default)]
struct TokenAnswer {
    access_token: Option<String>,
    expires_in: Option<u64>,
    refresh_token: Option<String>,
    error: Option<String>,
    error_description: Option<String>,
    interval: Option<u64>,
}

pub enum TokenReply {
    Tokens(Tokens),
    /// The error name, and the new pause between questions when GitHub asks for one.
    Refused {
        error: String,
        description: String,
        interval: Option<u64>,
    },
}

#[derive(Deserialize)]
struct User {
    login: String,
}

#[derive(Deserialize)]
struct Installations {
    installations: Vec<Installation>,
}

#[derive(Deserialize)]
struct Installation {
    id: u64,
}

#[derive(Deserialize)]
struct Repositories {
    total_count: u64,
}

pub fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |time| time.as_secs())
}

impl Api {
    pub fn github(client_id: &str) -> Self {
        Self::new(
            client_id,
            "https://github.com",
            "https://api.github.com",
            true,
        )
    }

    pub(super) fn new(client_id: &str, web: &str, rest: &str, https_only: bool) -> Self {
        let agent = Agent::config_builder()
            .https_only(https_only)
            .http_status_as_error(false)
            .timeout_global(Some(TIMEOUT))
            .user_agent("open-mdHaus")
            .build()
            .into();
        Self {
            client_id: client_id.to_string(),
            web: web.to_string(),
            rest: rest.to_string(),
            agent,
        }
    }

    fn post<T: DeserializeOwned>(
        &self,
        path: &str,
        fields: &[(&str, &str)],
    ) -> Result<T, ApiError> {
        let mut response = self
            .agent
            .post(format!("{}{path}", self.web))
            .header("Accept", "application/json")
            .send_form(
                [("client_id", self.client_id.as_str())]
                    .into_iter()
                    .chain(fields.iter().copied()),
            )?;
        if !response.status().is_success() {
            return Err(ApiError::Other(format!(
                "GitHub answered {}.",
                response.status()
            )));
        }
        Ok(response.body_mut().read_json()?)
    }

    fn get<T: DeserializeOwned>(&self, path: &str, token: &str) -> Result<T, ApiError> {
        let mut response = self
            .agent
            .get(format!("{}{path}", self.rest))
            .header("Accept", "application/vnd.github+json")
            .header("X-GitHub-Api-Version", "2026-03-10")
            .header("Authorization", format!("Bearer {token}"))
            .call()?;
        match response.status() {
            status if status.is_success() => Ok(response.body_mut().read_json()?),
            status if status.as_u16() == 401 => Err(ApiError::SignedOut),
            status => Err(ApiError::Other(format!("GitHub answered {status}."))),
        }
    }

    pub fn device_code(&self) -> Result<DeviceCode, ApiError> {
        self.post("/login/device/code", &[])
    }

    pub fn exchange(&self, device_code: &str) -> Result<TokenReply, ApiError> {
        self.tokens(&[
            ("device_code", device_code),
            ("grant_type", "urn:ietf:params:oauth:grant-type:device_code"),
        ])
    }

    pub fn refresh(&self, refresh_token: &str) -> Result<TokenReply, ApiError> {
        self.tokens(&[
            ("refresh_token", refresh_token),
            ("grant_type", "refresh_token"),
        ])
    }

    fn tokens(&self, fields: &[(&str, &str)]) -> Result<TokenReply, ApiError> {
        let answer: TokenAnswer = self.post("/login/oauth/access_token", fields)?;
        Ok(match answer.access_token {
            Some(access_token) => TokenReply::Tokens(Tokens {
                access_token,
                expires_at: answer.expires_in.map(|seconds| now() + seconds),
                refresh_token: answer.refresh_token,
            }),
            None => TokenReply::Refused {
                error: answer.error.unwrap_or_default(),
                description: answer.error_description.unwrap_or_default(),
                interval: answer.interval,
            },
        })
    }

    pub fn user(&self, token: &str) -> Result<String, ApiError> {
        self.get::<User>("/user", token).map(|user| user.login)
    }

    /// How many repositories the user has let the app into, over all their accounts.
    pub fn repository_count(&self, token: &str) -> Result<u64, ApiError> {
        let found: Installations = self.get("/user/installations?per_page=100", token)?;
        found.installations.iter().try_fold(0, |sum, installation| {
            let path = format!(
                "/user/installations/{}/repositories?per_page=1",
                installation.id
            );
            Ok(sum + self.get::<Repositories>(&path, token)?.total_count)
        })
    }
}
