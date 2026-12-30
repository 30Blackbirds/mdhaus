use serde::{Deserialize, Serialize};

/// Times are seconds since 1970. GitHub leaves them out for tokens that do not expire.
#[derive(Clone, Deserialize, PartialEq, Serialize)]
pub struct Tokens {
    pub access_token: String,
    pub expires_at: Option<u64>,
    pub refresh_token: Option<String>,
}

pub trait TokenStore: Send + Sync {
    fn load(&self) -> Result<Option<Tokens>, String>;
    fn save(&self, tokens: &Tokens) -> Result<(), String>;
    fn clear(&self) -> Result<(), String>;
}

/// An entry in the user's login keychain.
pub struct Keychain {
    #[cfg_attr(not(target_os = "macos"), allow(dead_code))]
    pub service: &'static str,
}

#[cfg(target_os = "macos")]
mod keychain {
    use super::{Keychain, TokenStore, Tokens};
    use security_framework::base::Error;
    use security_framework::passwords::{
        delete_generic_password, get_generic_password, set_generic_password,
    };

    const ACCOUNT: &str = "GitHub";
    const NOT_FOUND: i32 = -25300;

    fn unless_missing<T>(result: Result<T, Error>) -> Result<Option<T>, String> {
        match result {
            Ok(value) => Ok(Some(value)),
            Err(error) if error.code() == NOT_FOUND => Ok(None),
            Err(error) => Err(error.to_string()),
        }
    }

    impl TokenStore for Keychain {
        fn load(&self) -> Result<Option<Tokens>, String> {
            let saved = unless_missing(get_generic_password(self.service, ACCOUNT))?;
            // An entry that cannot be read is the same as none: signing in again replaces it.
            Ok(saved.and_then(|bytes| serde_json::from_slice(&bytes).ok()))
        }

        fn save(&self, tokens: &Tokens) -> Result<(), String> {
            let bytes = serde_json::to_vec(tokens).map_err(|error| error.to_string())?;
            set_generic_password(self.service, ACCOUNT, &bytes).map_err(|error| error.to_string())
        }

        fn clear(&self) -> Result<(), String> {
            unless_missing(delete_generic_password(self.service, ACCOUNT)).map(|_| ())
        }
    }

    /// Run by hand: `cargo test keychain -- --ignored`. Build machines have no login keychain.
    #[test]
    #[ignore = "writes to the login keychain"]
    fn keeps_replaces_and_removes_tokens() {
        let store = Keychain {
            service: "open mdHaus test",
        };
        store.clear().unwrap();
        assert!(store.load().unwrap().is_none());
        for access_token in ["first", "second"] {
            let tokens = Tokens {
                access_token: access_token.to_string(),
                expires_at: Some(1),
                refresh_token: None,
            };
            store.save(&tokens).unwrap();
            assert!(store.load().unwrap() == Some(tokens));
        }
        store.clear().unwrap();
        assert!(store.load().unwrap().is_none());
        store.clear().unwrap();
    }
}

/// The app ships for macOS only; elsewhere it builds for the checks, without a place for tokens.
#[cfg(not(target_os = "macos"))]
impl TokenStore for Keychain {
    fn load(&self) -> Result<Option<Tokens>, String> {
        Ok(None)
    }

    fn save(&self, _tokens: &Tokens) -> Result<(), String> {
        Err("Signing in to GitHub needs the macOS keychain.".to_string())
    }

    fn clear(&self) -> Result<(), String> {
        Ok(())
    }
}
