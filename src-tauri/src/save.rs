use std::fs::{self, File};
use std::io::{ErrorKind, Write};
use std::path::{Path, PathBuf};

/// Replace a file's text in one step, so a crash or a full disk never leaves half a file.
///
/// The text goes to a temporary file next to it, which then takes the file's place.
pub fn write_text(path: &Path, content: &str) -> std::io::Result<()> {
    // Follow a link, so the link stays and the file it points to is saved.
    let target = path.canonicalize().unwrap_or_else(|_| path.to_path_buf());
    let temporary = temporary_path(&target);

    let written = write_temporary(&target, &temporary, content)
        .and_then(|()| fs::rename(&temporary, &target));
    let Err(error) = written else {
        return Ok(());
    };
    let _ = fs::remove_file(&temporary);

    // The folder may refuse new files although the file itself can be changed.
    if error.kind() == ErrorKind::PermissionDenied && target.is_file() {
        return fs::write(&target, content);
    }
    Err(error)
}

fn temporary_path(target: &Path) -> PathBuf {
    let name = target.file_name().unwrap_or_default().to_string_lossy();
    target.with_file_name(format!(".{name}.{}.mdhaus-tmp", std::process::id()))
}

fn write_temporary(target: &Path, temporary: &Path, content: &str) -> std::io::Result<()> {
    let mut file = if target.exists() {
        // A copy brings permissions, tags and other metadata along.
        fs::copy(target, temporary)?;
        File::options().write(true).truncate(true).open(temporary)?
    } else {
        File::create(temporary)?
    };
    file.write_all(content.as_bytes())?;
    file.sync_all()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_dir::TestDir;
    use std::fs;

    #[test]
    fn never_changes_the_old_file_in_place() {
        let dir = TestDir::new("save-in-place");
        let file = dir.write("song.md", "old text");
        // A second name for the same file on disk shows whether that file was written to.
        let old = dir.path().join("old.md");
        fs::hard_link(&file, &old).unwrap();

        write_text(&file, "new text").unwrap();

        assert_eq!(fs::read_to_string(&file).unwrap(), "new text");
        assert_eq!(fs::read_to_string(&old).unwrap(), "old text");
    }

    #[test]
    fn leaves_no_other_files_behind() {
        let dir = TestDir::new("save-leftovers");
        let file = dir.write("song.md", "old text");
        write_text(&file, "new text").unwrap();
        write_text(&dir.path().join("new.md"), "first text").unwrap();
        assert_eq!(dir.names(), ["new.md", "song.md"]);
    }

    #[cfg(unix)]
    #[test]
    fn keeps_permissions_and_links() {
        use std::os::unix::fs::{symlink, PermissionsExt};
        let dir = TestDir::new("save-metadata");
        let file = dir.write("song.md", "old text");
        fs::set_permissions(&file, fs::Permissions::from_mode(0o640)).unwrap();
        let link = dir.path().join("link.md");
        symlink(&file, &link).unwrap();

        write_text(&link, "new text").unwrap();

        assert!(fs::symlink_metadata(&link).unwrap().is_symlink());
        assert_eq!(fs::read_to_string(&file).unwrap(), "new text");
        assert_eq!(
            fs::metadata(&file).unwrap().permissions().mode() & 0o777,
            0o640
        );
    }

    #[cfg(unix)]
    #[test]
    fn respects_a_read_only_file() {
        use std::os::unix::fs::PermissionsExt;
        let dir = TestDir::new("save-read-only");
        let file = dir.write("song.md", "old text");
        fs::set_permissions(&file, fs::Permissions::from_mode(0o444)).unwrap();
        assert!(write_text(&file, "new text").is_err());
        assert_eq!(fs::read_to_string(&file).unwrap(), "old text");
        assert_eq!(dir.names(), ["song.md"]);
    }

    #[cfg(unix)]
    #[test]
    fn saves_in_a_folder_that_takes_no_new_files() {
        use std::os::unix::fs::PermissionsExt;
        let dir = TestDir::new("save-locked-folder");
        let file = dir.write("song.md", "old text");
        fs::set_permissions(dir.path(), fs::Permissions::from_mode(0o555)).unwrap();
        let saved = write_text(&file, "new text");
        fs::set_permissions(dir.path(), fs::Permissions::from_mode(0o755)).unwrap();
        saved.unwrap();
        assert_eq!(fs::read_to_string(&file).unwrap(), "new text");
    }
}
