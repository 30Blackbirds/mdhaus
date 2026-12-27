use std::path::Path;

const SITE_FOLDER: &str = ".vitepress";
/// The names VitePress looks for, in its order.
const CONFIG_NAMES: [&str; 6] = [
    "config.js",
    "config.ts",
    "config.cjs",
    "config.mjs",
    "config.cts",
    "config.mts",
];

/// The text of the VitePress config of a folder. It is only read, never run.
#[tauri::command]
pub fn read_docs_config(folder: String) -> Result<Option<String>, String> {
    let site = Path::new(&folder).join(SITE_FOLDER);
    let config = CONFIG_NAMES
        .iter()
        .map(|name| site.join(name))
        .find(|path| path.is_file());
    config
        .map(|path| std::fs::read_to_string(path).map_err(|error| error.to_string()))
        .transpose()
}

pub fn is_docs_config(path: &Path) -> bool {
    let named = |path: Option<&Path>, names: &[&str]| {
        path.and_then(Path::file_name)
            .and_then(|name| name.to_str())
            .is_some_and(|name| names.contains(&name))
    };
    named(Some(path), &CONFIG_NAMES) && named(path.parent(), &[SITE_FOLDER])
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_dir::TestDir;

    #[test]
    fn reads_the_config_vitepress_would_use() {
        let dir = TestDir::new("docs-config");
        let folder = dir.path().to_string_lossy().to_string();
        assert_eq!(read_docs_config(folder.clone()), Ok(None));
        dir.write(".vitepress/config.mts", "second");
        dir.write(".vitepress/config.ts", "first");
        assert_eq!(read_docs_config(folder), Ok(Some("first".to_string())));
    }

    #[test]
    fn knows_a_config_from_other_files() {
        assert!(is_docs_config(Path::new("/songs/.vitepress/config.mts")));
        assert!(!is_docs_config(Path::new("/songs/config.ts")));
        assert!(!is_docs_config(Path::new("/songs/.vitepress/theme.ts")));
    }
}
