use std::path::{Path, PathBuf};

/// Moves a file to the Trash and returns where it is now. If that is not possible, as on some network
/// drives, the file stays where it was.
#[cfg(target_os = "macos")]
pub fn move_to_trash(path: &Path) -> Result<PathBuf, String> {
    use objc2_foundation::{NSFileManager, NSString, NSURL};

    let url = NSURL::fileURLWithPath(&NSString::from_str(&path.to_string_lossy()));
    let mut moved_to = None;
    NSFileManager::defaultManager()
        .trashItemAtURL_resultingItemURL_error(&url, Some(&mut moved_to))
        .map_err(|error| error.localizedDescription().to_string())?;

    Ok(moved_to
        .and_then(|url| url.path())
        .map(|path| PathBuf::from(path.to_string()))
        .unwrap_or_default())
}

#[cfg(not(target_os = "macos"))]
pub fn move_to_trash(_path: &Path) -> Result<PathBuf, String> {
    Err("Files can only be moved to the Trash on a Mac.".to_string())
}

#[cfg(all(test, target_os = "macos"))]
mod tests {
    use super::*;
    use crate::test_dir::TestDir;
    use std::fs;

    #[test]
    fn moves_the_file_with_its_text() {
        let dir = TestDir::new("trash");
        let file = dir.write("Ace of Spades æøå.md", "# Motörhead");

        let trashed = move_to_trash(&file).unwrap();

        assert!(!file.exists());
        assert!(trashed
            .components()
            .any(|part| part.as_os_str() == ".Trash"));
        // Back again, so the test leaves nothing in the Trash.
        fs::rename(&trashed, &file).unwrap();
        assert_eq!(fs::read_to_string(&file).unwrap(), "# Motörhead");
    }

    #[test]
    fn says_so_when_the_file_is_gone() {
        let dir = TestDir::new("trash-missing");
        assert!(move_to_trash(&dir.path().join("Overkill.md")).is_err());
    }
}
