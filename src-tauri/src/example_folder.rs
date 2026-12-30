//! The example that a new user starts with. It is kept with the app's own data, so macOS does not
//! ask for access to the user's folders at the first start.

use crate::new_repository::NewFile;
use std::fs::{self, OpenOptions};
use std::io::{ErrorKind, Write};
use std::path::Path;
use tauri::{AppHandle, Manager};

/// Make the pages that are missing, and return the folder.
#[tauri::command]
pub fn prepare_example(
    app: AppHandle,
    name: String,
    files: Vec<NewFile>,
) -> Result<String, String> {
    let data = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?;
    let folder = data.join("examples").join(name);
    add_missing(&folder, &files)?;
    Ok(folder.to_string_lossy().to_string())
}

/// A page that exists is left alone: the user may have changed it.
fn add_missing(folder: &Path, files: &[NewFile]) -> Result<(), String> {
    fs::create_dir_all(folder).map_err(|error| error.to_string())?;
    for file in files {
        let path = file.path_in(folder)?;
        match OpenOptions::new().write(true).create_new(true).open(path) {
            Ok(mut page) => page
                .write_all(file.content().as_bytes())
                .map_err(|error| error.to_string())?,
            Err(error) if error.kind() == ErrorKind::AlreadyExists => {}
            Err(error) => return Err(error.to_string()),
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::add_missing;
    use crate::new_repository::NewFile;
    use crate::test_dir::TestDir;
    use std::fs;

    #[test]
    fn keeps_changes_and_brings_back_what_is_missing() {
        let dir = TestDir::new("example");
        let folder = dir.path().join("examples/Welcome");
        let files = ["1 River.md", "2 Storm.md"].map(|name| NewFile::new(name, "# Riff\n"));
        add_missing(&folder, &files).unwrap();

        fs::write(folder.join("1 River.md"), "mine").unwrap();
        fs::remove_file(folder.join("2 Storm.md")).unwrap();
        add_missing(&folder, &files).unwrap();

        let read = |name: &str| fs::read_to_string(folder.join(name)).unwrap();
        assert_eq!(read("1 River.md"), "mine");
        assert_eq!(read("2 Storm.md"), "# Riff\n");
    }

    #[test]
    fn stays_inside_the_folder() {
        let dir = TestDir::new("example-outside");
        let folder = dir.path().join("Welcome");
        assert!(add_missing(&folder, &[NewFile::new("../out.md", "")]).is_err());
        assert_eq!(dir.names(), ["Welcome"]);
    }
}
