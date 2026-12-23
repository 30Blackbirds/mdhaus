use std::collections::BTreeSet;
use std::fs;
use std::path::{Path, PathBuf};

use time::OffsetDateTime;

use crate::git_info::repository_root_for_path;

pub const BACKUP_DIR: &str = ".open-mdhaus-backup";

const NEWEST_KEPT: usize = 20;
const DAYS_KEPT: usize = 30;

/// Copy the file on disk to `.open-mdhaus-backup/` before it is overwritten.
///
/// Each copy has its own name with the time in UTC. The newest 20 are kept, and the first of each
/// day for the 30 latest days, so many saves in a row cannot push out the text from before them.
pub fn backup_markdown_file(file_path: &str) -> Result<(), String> {
    backup_at(Path::new(file_path), OffsetDateTime::now_utc())
}

fn backup_at(file: &Path, now: OffsetDateTime) -> Result<(), String> {
    if !file.is_file() {
        return Ok(());
    }

    let file = file.canonicalize().map_err(|error| error.to_string())?;
    let parent = file
        .parent()
        .ok_or("Cannot resolve backup directory.")?
        .to_path_buf();
    let base = repository_root_for_path(&file)?.unwrap_or_else(|| parent.clone());
    let root = base.join(BACKUP_DIR);
    let folder = root.join(parent.strip_prefix(&base).unwrap_or(Path::new("")));

    fs::create_dir_all(&folder).map_err(|error| error.to_string())?;
    keep_out_of_git(&root)?;

    let content = fs::read(&file).map_err(|error| error.to_string())?;
    let backups = list_backups(&folder, &file)?;
    let newest = backups.last().map(|(_, path)| fs::read(path));
    if matches!(newest, Some(Ok(newest)) if newest == content) {
        return Ok(());
    }

    let (stem, extension) = name_parts(&file);
    let destination = folder.join(format!("{stem}.{}{extension}", stamp(now)));
    fs::write(&destination, content).map_err(|error| error.to_string())?;
    remove_old(&list_backups(&folder, &file)?);
    Ok(())
}

/// The backups are for the user's own machine, also when a whole folder is committed.
fn keep_out_of_git(root: &Path) -> Result<(), String> {
    let ignore = root.join(".gitignore");
    if ignore.exists() {
        return Ok(());
    }
    fs::write(ignore, "*\n").map_err(|error| error.to_string())
}

/// "song.md" as "song" and ".md".
fn name_parts(file: &Path) -> (String, String) {
    let text = |part: Option<&std::ffi::OsStr>| part.unwrap_or_default().to_string_lossy().into();
    let stem: String = text(file.file_stem());
    let extension: String = text(file.extension());
    if extension.is_empty() {
        (stem, extension)
    } else {
        (stem, format!(".{extension}"))
    }
}

/// Sorts by time as text and has no ":", which Finder shows as "/".
fn stamp(time: OffsetDateTime) -> String {
    format!(
        "{:04}-{:02}-{:02}T{:02}{:02}{:02}.{:03}Z",
        time.year(),
        u8::from(time.month()),
        time.day(),
        time.hour(),
        time.minute(),
        time.second(),
        time.millisecond()
    )
}

fn is_stamp(text: &str) -> bool {
    let pattern = "0000-00-00T000000.000Z";
    text.len() == pattern.len()
        && text.chars().zip(pattern.chars()).all(|(found, wanted)| {
            if wanted == '0' {
                found.is_ascii_digit()
            } else {
                found == wanted
            }
        })
}

/// The backups of one file, oldest first.
fn list_backups(folder: &Path, file: &Path) -> Result<Vec<(String, PathBuf)>, String> {
    let (stem, extension) = name_parts(file);
    let mut backups: Vec<(String, PathBuf)> = fs::read_dir(folder)
        .map_err(|error| error.to_string())?
        .flatten()
        .filter_map(|entry| {
            let name = entry.file_name().to_string_lossy().to_string();
            let time = name
                .strip_prefix(&format!("{stem}."))?
                .strip_suffix(&extension)?;
            is_stamp(time).then(|| (time.to_string(), entry.path()))
        })
        .collect();
    backups.sort();
    Ok(backups)
}

fn remove_old(backups: &[(String, PathBuf)]) {
    let day = |time: &str| time[..10].to_string();
    let days: BTreeSet<String> = backups.iter().map(|(time, _)| day(time)).collect();
    let mut days_left: BTreeSet<String> = days.into_iter().rev().take(DAYS_KEPT).collect();

    for (index, (time, path)) in backups.iter().enumerate() {
        let first_of_day = days_left.remove(&day(time));
        if !first_of_day && index + NEWEST_KEPT < backups.len() {
            let _ = fs::remove_file(path);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_dir::TestDir;

    fn backups(dir: &TestDir) -> Vec<String> {
        fn walk(folder: &Path, found: &mut Vec<String>) {
            for entry in fs::read_dir(folder).unwrap() {
                let path = entry.unwrap().path();
                if path.is_dir() {
                    walk(&path, found);
                } else if path.extension().is_some_and(|value| value == "md") {
                    found.push(fs::read_to_string(&path).unwrap());
                }
            }
        }
        let mut found = Vec::new();
        walk(&dir.path().join(".open-mdhaus-backup"), &mut found);
        found.sort();
        found
    }

    #[test]
    fn a_second_wrong_save_keeps_the_good_backup() {
        let dir = TestDir::new("backup-second-save");
        let file = dir.write("song.md", "good text");
        for text in ["wrong text", "wrong text again"] {
            backup_markdown_file(file.to_str().unwrap()).unwrap();
            fs::write(&file, text).unwrap();
            std::thread::sleep(std::time::Duration::from_millis(5));
        }
        assert_eq!(backups(&dir), ["good text", "wrong text"]);
    }

    fn at(day: i64, second: i64) -> OffsetDateTime {
        OffsetDateTime::from_unix_timestamp(1_798_000_000 / 86_400 * 86_400 + day * 86_400 + second)
            .unwrap()
    }

    #[test]
    fn many_saves_keep_the_first_text_of_the_day_and_the_newest() {
        let dir = TestDir::new("backup-many");
        let file = dir.write("song.md", "good text");
        for save in 0..60 {
            backup_at(&file, at(0, save)).unwrap();
            fs::write(&file, format!("wrong {save:02}")).unwrap();
        }
        let kept = backups(&dir);
        assert_eq!(kept.len(), NEWEST_KEPT + 1);
        assert_eq!(kept.first().unwrap(), "good text");
        assert_eq!(kept.last().unwrap(), "wrong 58");
    }

    #[test]
    fn old_days_are_removed() {
        let dir = TestDir::new("backup-days");
        let file = dir.write("song.md", "day 00");
        for day in 0..40 {
            backup_at(&file, at(day, 0)).unwrap();
            fs::write(&file, format!("day {:02}", day + 1)).unwrap();
        }
        let kept = backups(&dir);
        assert_eq!(kept.len(), DAYS_KEPT);
        assert_eq!(kept.first().unwrap(), "day 10");
    }

    #[test]
    fn the_same_text_is_kept_once() {
        let dir = TestDir::new("backup-same");
        let file = dir.write("song.md", "good text");
        backup_at(&file, at(0, 0)).unwrap();
        backup_at(&file, at(0, 1)).unwrap();
        assert_eq!(backups(&dir), ["good text"]);
    }

    #[test]
    fn files_with_similar_names_do_not_share_backups() {
        let dir = TestDir::new("backup-names");
        let song = dir.write("song.md", "song");
        let live = dir.write("song.live.md", "live");
        for save in 0..30 {
            backup_at(&song, at(0, save)).unwrap();
            fs::write(&song, format!("song {save}")).unwrap();
        }
        backup_at(&live, at(0, 0)).unwrap();
        let folder = dir.path().join(BACKUP_DIR);
        assert_eq!(list_backups(&folder, &live).unwrap().len(), 1);
        assert_eq!(list_backups(&folder, &song).unwrap().len(), NEWEST_KEPT + 1);
    }

    #[test]
    fn a_backup_from_an_older_version_stays_and_git_ignores_the_folder() {
        let dir = TestDir::new("backup-older");
        let file = dir.write("song.md", "good text");
        dir.write(".open-mdhaus-backup/song.md", "from 0.1.1");
        backup_at(&file, at(0, 0)).unwrap();
        assert_eq!(backups(&dir), ["from 0.1.1", "good text"]);
        let ignore = dir.path().join(BACKUP_DIR).join(".gitignore");
        assert_eq!(fs::read_to_string(ignore).unwrap(), "*\n");
    }
}
