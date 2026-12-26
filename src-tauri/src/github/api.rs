use super::token_store::Tokens;
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use ureq::{Agent, RequestBuilder};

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
pub struct User {
    pub login: String,
    pub id: u64,
}

#[derive(Deserialize)]
struct Installations {
    installations: Vec<Installation>,
}

#[derive(Deserialize)]
struct Installation {
    id: u64,
    account: Account,
}

/// A user or an organization that has let the app in.
#[derive(Debug, PartialEq, Deserialize, Serialize)]
pub struct Account {
    login: String,
    #[serde(rename(deserialize = "type"))]
    kind: String,
}

#[derive(Serialize)]
pub struct NewRepository<'a> {
    pub name: &'a str,
    pub private: bool,
}

#[derive(Debug, PartialEq)]
pub enum CreateReply {
    /// With the name GitHub gave it: `owner/name`.
    Created(String),
    NameTaken,
    NoAccess,
}

#[derive(Deserialize)]
struct Repository {
    full_name: String,
}

/// Why GitHub said no.
#[derive(Default, Deserialize)]
#[serde(default)]
struct Refusal {
    message: String,
    errors: Vec<RefusalDetail>,
}

#[derive(Default, Deserialize)]
#[serde(default)]
struct RefusalDetail {
    field: String,
    message: String,
}

/// A repository the user has let the app into.
#[derive(Debug, PartialEq, Deserialize)]
pub struct ListedRepository {
    pub full_name: String,
    pub private: bool,
    pub pushed_at: Option<String>,
}

#[derive(Deserialize)]
struct Repositories {
    total_count: u64,
    repositories: Vec<ListedRepository>,
}

/// The most GitHub gives in one answer.
const PAGE_SIZE: usize = 100;

pub fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |time| time.as_secs())
}

fn with_token<T>(request: RequestBuilder<T>, token: &str) -> RequestBuilder<T> {
    request
        .header("Accept", "application/vnd.github+json")
        .header("X-GitHub-Api-Version", "2026-03-10")
        .header("Authorization", format!("Bearer {token}"))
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
        let request = self.agent.get(format!("{}{path}", self.rest));
        let mut response = with_token(request, token).call()?;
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

    pub fn user(&self, token: &str) -> Result<User, ApiError> {
        self.get("/user", token)
    }

    fn installations(&self, token: &str) -> Result<Vec<Installation>, ApiError> {
        self.get::<Installations>("/user/installations?per_page=100", token)
            .map(|found| found.installations)
    }

    pub fn accounts(&self, token: &str) -> Result<Vec<Account>, ApiError> {
        let found = self.installations(token)?;
        Ok(found.into_iter().map(|one| one.account).collect())
    }

    /// Make an empty repository, for the user or for one of their organizations.
    pub fn create_repository(
        &self,
        token: &str,
        organization: Option<&str>,
        repository: &NewRepository,
    ) -> Result<CreateReply, ApiError> {
        let path = organization.map_or("/user/repos".to_string(), |name| {
            format!("/orgs/{name}/repos")
        });
        let request = self.agent.post(format!("{}{path}", self.rest));
        let body = serde_json::to_string(repository)
            .map_err(|error| ApiError::Other(error.to_string()))?;
        let mut response = with_token(request, token)
            .content_type("application/json")
            .send(body)?;
        let status = response.status();
        match status.as_u16() {
            201 => {
                let created: Repository = response.body_mut().read_json()?;
                Ok(CreateReply::Created(created.full_name))
            }
            401 => Err(ApiError::SignedOut),
            403 | 404 => Ok(CreateReply::NoAccess),
            _ => {
                let refusal: Refusal = response.body_mut().read_json().unwrap_or_default();
                let taken = |detail: &RefusalDetail| {
                    detail.field == "name" && detail.message.contains("already exists")
                };
                if refusal.errors.iter().any(taken) {
                    return Ok(CreateReply::NameTaken);
                }
                let details = refusal.errors.iter().map(|detail| detail.message.as_str());
                let reason: Vec<&str> = [refusal.message.as_str()]
                    .into_iter()
                    .chain(details)
                    .filter(|text| !text.is_empty())
                    .collect();
                Err(ApiError::Other(format!(
                    "GitHub answered {status}. {}",
                    reason.join(" ")
                )))
            }
        }
    }

    fn repositories_page(
        &self,
        token: &str,
        installation: &Installation,
        size: usize,
        page: usize,
    ) -> Result<Repositories, ApiError> {
        let path = format!(
            "/user/installations/{}/repositories?per_page={size}&page={page}",
            installation.id
        );
        self.get(&path, token)
    }

    /// The repositories the user has let the app into, the latest changed first.
    pub fn repositories(&self, token: &str) -> Result<Vec<ListedRepository>, ApiError> {
        let mut found = Vec::new();
        for installation in self.installations(token)? {
            for page in 1.. {
                let answer = self.repositories_page(token, &installation, PAGE_SIZE, page)?;
                let is_last = answer.repositories.len() < PAGE_SIZE;
                found.extend(answer.repositories);
                if is_last {
                    break;
                }
            }
        }
        // The dates are all in the same form, so the text sorts like the time.
        found.sort_by(|a, b| b.pushed_at.cmp(&a.pushed_at));
        Ok(found)
    }

    /// How many repositories the user has let the app into, over all their accounts.
    pub fn repository_count(&self, token: &str) -> Result<u64, ApiError> {
        self.installations(token)?
            .iter()
            .try_fold(0, |sum, installation| {
                let answer = self.repositories_page(token, installation, 1, 1)?;
                Ok(sum + answer.total_count)
            })
    }
}
