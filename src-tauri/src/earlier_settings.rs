//! macOS keeps the settings of the app under its identifier. The identifier changed after 0.4.0, so
//! the first start copies them from the earlier one.

use std::fs;
use std::io;
use std::path::Path;

const EARLIER_IDENTIFIER: &str = "com.klanghaus.open-mdhaus";

/// Call this before the window opens: the web view makes the new folder itself.
pub fn bring_along(identifier: &str) {
    let Some(home) = std::env::var_os("HOME") else {
        return;
    };
    let folders = Path::new(&home).join("Library/WebKit");
    if let Err(error) = copy_once(&folders.join(EARLIER_IDENTIFIER), &folders.join(identifier)) {
        eprintln!("Could not bring the earlier settings along: {error}");
    }
}

/// Copies through a folder beside it, so a copy that stopped midway is never used.
fn copy_once(from: &Path, to: &Path) -> io::Result<()> {
    if to.exists() || !from.is_dir() {
        return Ok(());
    }
    let unfinished = to.with_extension("unfinished");
    if unfinished.exists() {
        fs::remove_dir_all(&unfinished)?;
    }
    copy_folder(from, &unfinished)?;
    fs::rename(&unfinished, to)
}

fn copy_folder(from: &Path, to: &Path) -> io::Result<()> {
    fs::create_dir(to)?;
    for entry in fs::read_dir(from)? {
        let entry = entry?;
        let target = to.join(entry.file_name());
        let kind = entry.file_type()?;
        if kind.is_dir() {
            copy_folder(&entry.path(), &target)?;
        } else if kind.is_file() {
            fs::copy(entry.path(), target)?;
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::copy_once;
    use crate::temp_folder::TempFolder;
    use std::fs;

    #[test]
    fn copies_the_settings_the_first_time_only() {
        let folder = TempFolder::new("earlier-settings").unwrap();
        let (from, to) = (folder.path().join("a.earlier"), folder.path().join("a.now"));
        fs::create_dir_all(from.join("storage")).unwrap();
        fs::write(from.join("storage/data"), "river").unwrap();

        copy_once(&from, &to).unwrap();
        assert_eq!(
            fs::read_to_string(to.join("storage/data")).unwrap(),
            "river"
        );
        assert!(from.join("storage/data").exists());

        fs::write(to.join("storage/data"), "storm").unwrap();
        copy_once(&from, &to).unwrap();
        assert_eq!(
            fs::read_to_string(to.join("storage/data")).unwrap(),
            "storm"
        );
    }

    #[test]
    fn starts_over_after_a_copy_that_stopped_midway() {
        let folder = TempFolder::new("earlier-settings").unwrap();
        let (from, to) = (folder.path().join("a.earlier"), folder.path().join("a.now"));
        fs::create_dir(&from).unwrap();
        fs::write(from.join("data"), "river").unwrap();
        fs::create_dir(folder.path().join("a.unfinished")).unwrap();

        copy_once(&from, &to).unwrap();
        assert_eq!(fs::read_to_string(to.join("data")).unwrap(), "river");
        assert!(!folder.path().join("a.unfinished").exists());
    }

    #[test]
    fn does_nothing_without_earlier_settings() {
        let folder = TempFolder::new("earlier-settings").unwrap();
        let to = folder.path().join("a.now");
        copy_once(&folder.path().join("a.earlier"), &to).unwrap();
        assert!(!to.exists());
    }
}
