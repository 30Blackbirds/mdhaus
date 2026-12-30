use serde::Serialize;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct FileGitAuthor {
    pub name: String,
    pub email: String,
    pub committed_at: String,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct GitContributor {
    pub name: String,
    pub commit_count: u32,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceGitInfo {
    pub repository_root: String,
    pub workspace_path: String,
    pub workspace_relative_path: Option<String>,
    pub branch: String,
    pub remote_name: String,
    pub remote_url: String,
    pub github_repo: Option<String>,
    pub github_url: Option<String>,
}

/// What Git answered, without the line break at the end.
pub fn run_git(workspace: &Path, args: &[&str]) -> Result<String, String> {
    git_output(workspace, args).map(|output| output.trim().to_string())
}

/// Exactly what Git answered, for output where spaces and line breaks matter.
pub fn git_output(workspace: &Path, args: &[&str]) -> Result<String, String> {
    git_answer(git_command(workspace).args(args))
}

fn git_command(workspace: &Path) -> Command {
    let mut command = Command::new("git");
    command.arg("-C").arg(workspace);
    command
}

fn git_answer(command: &mut Command) -> Result<String, String> {
    let output = command.output().map_err(|error| error.to_string())?;

    if !output.status.success() {
        return Err(String::from_utf8_lossy(&output.stderr).trim().to_string());
    }

    Ok(String::from_utf8_lossy(&output.stdout).into_owned())
}

/// The same for a command that reads this text.
fn git_answer_to(command: &mut Command, input: &str) -> Result<(), String> {
    let mut child = command
        .stdin(Stdio::piped())
        .stdout(Stdio::null())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|error| error.to_string())?;
    // Git can stop before it has read it all. Its own message tells why.
    let written = child
        .stdin
        .take()
        .map_or(Ok(()), |mut stdin| stdin.write_all(input.as_bytes()));
    let output = child
        .wait_with_output()
        .map_err(|error| error.to_string())?;
    if !output.status.success() {
        return Err(String::from_utf8_lossy(&output.stderr).trim().to_string());
    }
    written.map_err(|error| error.to_string())
}

/// Set in repositories mdHaus made or got from GitHub. Others keep using the sign-in Git already has.
const APP_ACCESS_KEY: &str = "mdhaus.github";
const TOKEN_VARIABLE: &str = "MDHAUS_GITHUB_TOKEN";

pub fn use_app_access(repository: &Path) -> Result<(), String> {
    run_git(repository, &["config", APP_ACCESS_KEY, "true"]).map(|_| ())
}

pub fn uses_app_access(workspace_path: &str) -> bool {
    run_git(
        Path::new(workspace_path),
        &["config", "--type=bool", APP_ACCESS_KEY],
    )
    .is_ok_and(|value| value == "true")
}

/// Git that talks to a remote. A token is used for github.com only, and in place of every other
/// helper: those would save it, and it stops working after some hours.
fn remote_git_command(workspace: &Path, token: Option<&str>) -> Command {
    let mut command = git_command(workspace);
    // There is no terminal to ask in.
    command.env("GIT_TERMINAL_PROMPT", "0");
    if let Some(token) = token {
        let helper =
            format!("!echo username=x-access-token; echo \"password=${TOKEN_VARIABLE}\"; :");
        command
            .args(["-c", "credential.https://github.com.helper="])
            .arg("-c")
            .arg(format!("credential.https://github.com.helper={helper}"))
            .env(TOKEN_VARIABLE, token);
    }
    command
}

/// Get a repository into an empty folder.
pub fn clone_repository(url: &str, folder: &Path, token: Option<&str>) -> Result<(), String> {
    git_answer(remote_git_command(folder, token).args(["clone", "-q", "--", url, "."])).map(|_| ())
}

/// The `owner/name` a folder has as its origin on GitHub.
pub fn github_repository(folder: &Path) -> Option<String> {
    let url = run_git(folder, &["remote", "get-url", "origin"]).ok()?;
    parse_github_repo(&url).map(|(repository, _)| repository)
}

fn canonicalize_path(path: &Path) -> Result<PathBuf, String> {
    path.canonicalize().map_err(|error| error.to_string())
}

fn relative_workspace_path(repository_root: &Path, workspace_path: &Path) -> Option<String> {
    let relative = workspace_path.strip_prefix(repository_root).ok()?;
    let value = relative.to_string_lossy().trim_matches('/').to_string();
    if value.is_empty() {
        return None;
    }

    Some(value)
}

fn first_remote(workspace: &Path) -> Result<String, String> {
    let remotes = run_git(workspace, &["remote"])?;
    let remote = remotes
        .lines()
        .map(str::trim)
        .find(|name| !name.is_empty())
        .ok_or_else(|| "No git remotes configured.".to_string())?;

    Ok(remote.to_string())
}

pub fn parse_github_repo(remote_url: &str) -> Option<(String, String)> {
    let trimmed = remote_url.trim();
    if trimmed.is_empty() {
        return None;
    }

    if let Some(rest) = trimmed.strip_prefix("https://github.com/") {
        return github_repo_from_path(rest);
    }

    if let Some(rest) = trimmed.strip_prefix("http://github.com/") {
        return github_repo_from_path(rest);
    }

    if let Some(rest) = trimmed.strip_prefix("git@github.com:") {
        return github_repo_from_path(rest);
    }

    if let Some(rest) = trimmed.strip_prefix("ssh://git@github.com/") {
        return github_repo_from_path(rest);
    }

    None
}

fn github_repo_from_path(path: &str) -> Option<(String, String)> {
    let normalized = path.trim().trim_end_matches(".git").trim_matches('/');
    if normalized.is_empty() || !normalized.contains('/') {
        return None;
    }

    let repo = normalized.to_string();
    let url = format!("https://github.com/{repo}");
    Some((repo, url))
}

pub fn get_workspace_git_info(workspace_path: &str) -> Result<Option<WorkspaceGitInfo>, String> {
    let workspace = PathBuf::from(workspace_path);
    if !workspace.is_dir() {
        return Err("Selected path is not a directory.".to_string());
    }

    let repository_root = match run_git(&workspace, &["rev-parse", "--show-toplevel"]) {
        Ok(value) => PathBuf::from(value),
        Err(_) => return Ok(None),
    };

    let workspace_canonical = canonicalize_path(&workspace)?;
    let repository_canonical = canonicalize_path(&repository_root)?;

    let branch = run_git(&workspace_canonical, &["branch", "--show-current"])?;
    if branch.is_empty() {
        return Ok(None);
    }

    let remote_name = {
        let remotes = run_git(&workspace_canonical, &["remote"])?;
        if remotes.lines().any(|name| name.trim() == "origin") {
            "origin".to_string()
        } else {
            first_remote(&workspace_canonical)?
        }
    };

    let remote_url = run_git(&workspace_canonical, &["remote", "get-url", &remote_name])?;

    let (github_repo, github_url) = parse_github_repo(&remote_url)
        .map(|(repo, url)| (Some(repo), Some(url)))
        .unwrap_or((None, None));

    Ok(Some(WorkspaceGitInfo {
        repository_root: repository_canonical.to_string_lossy().to_string(),
        workspace_path: workspace_canonical.to_string_lossy().to_string(),
        workspace_relative_path: relative_workspace_path(
            &repository_canonical,
            &workspace_canonical,
        ),
        branch,
        remote_name,
        remote_url,
        github_repo,
        github_url,
    }))
}

pub fn get_workspace_git_changed_paths(workspace_path: &str) -> Result<Vec<String>, String> {
    let workspace = PathBuf::from(workspace_path);
    if !workspace.is_dir() {
        return Err("Selected path is not a directory.".to_string());
    }

    let repository_root = match run_git(&workspace, &["rev-parse", "--show-toplevel"]) {
        Ok(value) => PathBuf::from(value),
        Err(_) => return Ok(Vec::new()),
    };

    let workspace_canonical = canonicalize_path(&workspace)?;
    let repository_canonical = canonicalize_path(&repository_root)?;
    // With -z, names are not quoted, and each entry ends with a zero byte.
    let status = git_output(
        &workspace_canonical,
        &["status", "--porcelain", "-z", "--untracked-files=all"],
    )?;

    let mut changed = Vec::new();
    let workspace_prefix = workspace_canonical.to_string_lossy().to_string();
    let mut entries = status.split('\0');

    while let Some(entry) = entries.next() {
        // Two letters for the state and a space, then the path.
        let (Some(state), Some(relative)) = (entry.get(..2), entry.get(3..)) else {
            continue;
        };
        if state.contains(['R', 'C']) {
            // The old name comes as an entry of its own.
            entries.next();
        }

        let full_path = repository_canonical.join(relative);
        let full_string = full_path.to_string_lossy().to_string();
        if full_string == workspace_prefix
            || full_string.starts_with(&format!("{workspace_prefix}/"))
        {
            changed.push(full_string);
        }
    }

    Ok(changed)
}

pub fn repository_root_for_path(path: &Path) -> Result<Option<PathBuf>, String> {
    if !path.exists() {
        return Ok(None);
    }

    let lookup_path = if path.is_dir() {
        path
    } else {
        path.parent().unwrap_or(path)
    };

    match run_git(lookup_path, &["rev-parse", "--show-toplevel"]) {
        Ok(value) => Ok(Some(PathBuf::from(value))),
        Err(_) => Ok(None),
    }
}

fn parse_file_git_author(output: &str) -> Result<Option<FileGitAuthor>, String> {
    let line = output.lines().next().unwrap_or("").trim();
    if line.is_empty() {
        return Ok(None);
    }

    let parts: Vec<&str> = line.split('\t').collect();
    if parts.len() != 3 {
        return Err("Unexpected git log format.".to_string());
    }

    Ok(Some(FileGitAuthor {
        name: parts[0].trim().to_string(),
        email: parts[1].trim().to_string(),
        committed_at: parts[2].trim().to_string(),
    }))
}

fn parse_shortlog_line(line: &str) -> Option<GitContributor> {
    let trimmed = line.trim();
    if trimmed.is_empty() {
        return None;
    }

    let (count_part, name) = if let Some(tab_index) = trimmed.find('\t') {
        (trimmed[..tab_index].trim(), trimmed[tab_index + 1..].trim())
    } else {
        let mut pieces = trimmed.splitn(2, ' ');
        let count = pieces.next()?.trim();
        let author = pieces.next()?.trim();
        (count, author)
    };

    if name.is_empty() {
        return None;
    }

    let commit_count = count_part.parse::<u32>().ok()?;
    Some(GitContributor {
        name: name.to_string(),
        commit_count,
    })
}

pub fn get_file_last_author(file_path: &str) -> Result<Option<FileGitAuthor>, String> {
    let file = PathBuf::from(file_path);
    if !file.is_file() {
        return Ok(None);
    }

    let Some(repository_root) = repository_root_for_path(&file)? else {
        return Ok(None);
    };

    let file_canonical = canonicalize_path(&file)?;
    let repo_canonical = canonicalize_path(&repository_root)?;
    let relative = match file_canonical.strip_prefix(&repo_canonical) {
        Ok(value) => value.to_string_lossy().to_string(),
        Err(_) => return Ok(None),
    };

    let output = match run_git(
        &repo_canonical,
        &[
            "log",
            "-1",
            "--follow",
            "--format=%an\t%ae\t%cI",
            "--",
            &relative,
        ],
    ) {
        Ok(value) => value,
        Err(_) => return Ok(None),
    };

    parse_file_git_author(&output)
}

pub fn get_repository_contributors(workspace_path: &str) -> Result<Vec<GitContributor>, String> {
    let workspace = PathBuf::from(workspace_path);
    if !workspace.is_dir() {
        return Err("Selected path is not a directory.".to_string());
    }

    let Some(repository_root) = repository_root_for_path(&workspace)? else {
        return Ok(Vec::new());
    };

    let repo_canonical = canonicalize_path(&repository_root)?;
    let output = run_git(&repo_canonical, &["shortlog", "-sn", "--all"])?;

    let mut contributors: Vec<GitContributor> =
        output.lines().filter_map(parse_shortlog_line).collect();

    contributors.sort_by(|left, right| {
        right
            .commit_count
            .cmp(&left.commit_count)
            .then_with(|| left.name.cmp(&right.name))
    });

    Ok(contributors)
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct GitCommitResult {
    pub summary: String,
    pub files: Vec<String>,
}

pub fn git_commit_workspace(
    workspace_path: &str,
    message: &str,
    files: &[String],
) -> Result<GitCommitResult, String> {
    let trimmed = message.trim();
    if trimmed.is_empty() {
        return Err("Commit message cannot be empty.".to_string());
    }

    if files.is_empty() {
        return Err("No files selected.".to_string());
    }

    let workspace = PathBuf::from(workspace_path);
    if !workspace.is_dir() {
        return Err("Selected path is not a directory.".to_string());
    }

    let Some(repository_root) = repository_root_for_path(&workspace)? else {
        return Err("Not a git repository.".to_string());
    };

    let workspace_canonical = canonicalize_path(&workspace)?;
    let repo_canonical = canonicalize_path(&repository_root)?;

    for relative in files {
        let absolute = if relative == "." {
            workspace_canonical.clone()
        } else {
            workspace_canonical.join(relative)
        };

        let repo_relative = absolute
            .strip_prefix(&repo_canonical)
            .map_err(|_| format!("File is outside git repository: {relative}"))?
            .to_string_lossy()
            .to_string();

        run_git(&repo_canonical, &["add", "--", &repo_relative])?;
    }

    run_git(&repo_canonical, &["commit", "-m", trimmed])?;

    let summary = run_git(&repo_canonical, &["log", "-1", "--format=%h %s"])?;

    Ok(GitCommitResult {
        summary,
        files: files.to_vec(),
    })
}

pub fn git_commit_file(file_path: &str, message: &str) -> Result<String, String> {
    let trimmed = message.trim();
    if trimmed.is_empty() {
        return Err("Commit message cannot be empty.".to_string());
    }

    let file = PathBuf::from(file_path);
    if !file.is_file() {
        return Err("File does not exist.".to_string());
    }

    let Some(repository_root) = repository_root_for_path(&file)? else {
        return Err("Not a git repository.".to_string());
    };

    let file_canonical = canonicalize_path(&file)?;
    let repo_canonical = canonicalize_path(&repository_root)?;
    let relative = match file_canonical.strip_prefix(&repo_canonical) {
        Ok(value) => value.to_string_lossy().to_string(),
        Err(_) => return Err("File is outside git repository.".to_string()),
    };

    run_git(&repo_canonical, &["add", "--", &relative])?;
    run_git(&repo_canonical, &["commit", "-m", trimmed, "--", &relative])?;

    let summary = run_git(
        &repo_canonical,
        &["log", "-1", "--format=%h %s", "--", &relative],
    )?;

    Ok(summary)
}

/// Commit exactly these files, and what is changed or removed in those Git knows already.
/// Does nothing when all of it is committed.
pub fn commit_listed_files(
    repository: &Path,
    files: &[String],
    message: &str,
) -> Result<(), String> {
    run_git(repository, &["add", "--update"])?;
    // The names go in as text: there can be more than fit in a command.
    let mut command = git_command(repository);
    command.args(["--literal-pathspecs", "add"]);
    command.args(["--pathspec-from-file=-", "--pathspec-file-nul"]);
    git_answer_to(&mut command, &files.join("\0"))?;
    if run_git(repository, &["diff", "--cached", "--quiet"]).is_err() {
        run_git(repository, &["commit", "-q", "-m", message])?;
    }
    Ok(())
}

struct WorkspaceGitRemote {
    repository: PathBuf,
    remote_name: String,
    branch: String,
}

fn workspace_git_remote(workspace_path: &str) -> Result<Option<WorkspaceGitRemote>, String> {
    let workspace = PathBuf::from(workspace_path);
    if !workspace.is_dir() {
        return Err("Selected path is not a directory.".to_string());
    }

    let repository_root = match run_git(&workspace, &["rev-parse", "--show-toplevel"]) {
        Ok(value) => PathBuf::from(value),
        Err(_) => return Ok(None),
    };

    let workspace_canonical = canonicalize_path(&workspace)?;
    let repository_canonical = canonicalize_path(&repository_root)?;

    let branch = run_git(&workspace_canonical, &["branch", "--show-current"])?;
    if branch.is_empty() {
        return Ok(None);
    }

    let remote_name = {
        let remotes = run_git(&workspace_canonical, &["remote"])?;
        if remotes.lines().any(|name| name.trim() == "origin") {
            "origin".to_string()
        } else {
            match first_remote(&workspace_canonical) {
                Ok(name) => name,
                Err(_) => return Ok(None),
            }
        }
    };

    Ok(Some(WorkspaceGitRemote {
        repository: repository_canonical,
        remote_name,
        branch,
    }))
}

pub fn git_push_workspace(workspace_path: &str, token: Option<&str>) -> Result<String, String> {
    let Some(ctx) = workspace_git_remote(workspace_path)? else {
        return Err("Not a git repository with a remote.".to_string());
    };

    git_answer(remote_git_command(&ctx.repository, token).args([
        "push",
        &ctx.remote_name,
        &ctx.branch,
    ]))?;

    Ok(format!("Pushed to {}/{}", ctx.remote_name, ctx.branch))
}

pub fn git_pull_workspace(workspace_path: &str, token: Option<&str>) -> Result<String, String> {
    let Some(ctx) = workspace_git_remote(workspace_path)? else {
        return Err("Not a git repository with a remote.".to_string());
    };

    git_answer(remote_git_command(&ctx.repository, token).args([
        "pull",
        "--ff-only",
        &ctx.remote_name,
        &ctx.branch,
    ]))?;

    Ok(format!("Pulled from {}/{}", ctx.remote_name, ctx.branch))
}

pub fn get_file_content_at_head(file_path: &str) -> Result<Option<String>, String> {
    let file = PathBuf::from(file_path);
    if !file.is_file() {
        return Ok(None);
    }

    let Some(repository_root) = repository_root_for_path(&file)? else {
        return Ok(None);
    };

    let file_canonical = canonicalize_path(&file)?;
    let repo_canonical = canonicalize_path(&repository_root)?;
    let relative = match file_canonical.strip_prefix(&repo_canonical) {
        Ok(value) => value.to_string_lossy().to_string(),
        Err(_) => return Ok(None),
    };

    let spec = format!("HEAD:{relative}");
    match git_output(&repo_canonical, &["show", &spec]) {
        Ok(content) => Ok(Some(content)),
        Err(_) => Ok(None),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_dir::TestDir;

    /// A repository with these files committed.
    fn repository(name: &str, files: &[&str]) -> TestDir {
        let dir = TestDir::new(name);
        git(&dir, &["init", "-q"]);
        for file in files {
            dir.write(file, "first\n\n");
        }
        git(&dir, &["add", "."]);
        git(&dir, &["commit", "-q", "-m", "docs: add songs"]);
        dir
    }

    fn git(dir: &TestDir, args: &[&str]) {
        let identity = ["-c", "user.name=Test", "-c", "user.email=test@example.com"];
        run_git(dir.path(), &[&identity, args].concat()).unwrap();
    }

    fn changed(dir: &TestDir) -> Vec<String> {
        let root = format!("{}/", dir.path().display());
        let mut paths: Vec<String> = get_workspace_git_changed_paths(dir.path().to_str().unwrap())
            .unwrap()
            .iter()
            .map(|path| path.strip_prefix(&root).unwrap().to_string())
            .collect();
        paths.sort();
        paths
    }

    /// What Git would sign in to this host with. Never asks the sign-ins of the person testing.
    fn credentials(dir: &TestDir, host: &str, token: Option<&str>) -> Result<String, String> {
        dir.write("ask", &format!("protocol=https\nhost={host}\n\n"));
        let ask = std::fs::File::open(dir.path().join("ask")).unwrap();
        git_answer(
            remote_git_command(dir.path(), token)
                .args(["credential", "fill"])
                .env("GIT_CONFIG_GLOBAL", "/dev/null")
                .env("GIT_CONFIG_NOSYSTEM", "1")
                .env("GIT_ASKPASS", "false")
                .stdin(ask),
        )
    }

    #[test]
    fn signs_in_to_github_with_the_token_and_nowhere_else() {
        let dir = repository("git-token", &["a.md"]);
        let own = "!echo username=ronja; echo password=own; :";
        git(&dir, &["config", "credential.helper", own]);
        git(
            &dir,
            &["config", "credential.https://github.com.helper", own],
        );

        let github = credentials(&dir, "github.com", Some("secret")).unwrap();
        assert!(github.contains("username=x-access-token\npassword=secret"));
        for (host, token) in [("example.com", Some("secret")), ("github.com", None)] {
            let answer = credentials(&dir, host, token).unwrap();
            assert!(answer.contains("password=own"), "{host}");
        }
    }

    #[test]
    fn uses_the_app_access_only_where_it_was_asked_for() {
        let dir = repository("git-access", &["a.md"]);
        let path = dir.path().to_string_lossy().to_string();
        assert!(!uses_app_access(&path));
        use_app_access(dir.path()).unwrap();
        assert!(uses_app_access(&path));
    }

    #[test]
    fn lists_changed_files_with_their_full_path() {
        let dir = repository("git-changed", &["album/storm.md", "tour/river.md"]);
        dir.write("album/storm.md", "second");
        dir.write("tour/river.md", "second");
        assert_eq!(changed(&dir), ["album/storm.md", "tour/river.md"]);
    }

    #[test]
    fn lists_names_with_spaces_and_danish_letters() {
        let dir = repository("git-names", &["storm.md"]);
        dir.write("sorte får.md", "new");
        assert_eq!(changed(&dir), ["sorte får.md"]);
    }

    #[test]
    fn lists_the_new_name_of_a_renamed_file() {
        let dir = repository("git-renamed", &["storm.md"]);
        git(&dir, &["mv", "storm.md", "river -> sea.md"]);
        assert_eq!(changed(&dir), ["river -> sea.md"]);
    }

    #[test]
    fn reads_the_committed_text_unchanged() {
        let dir = repository("git-head", &["storm.md"]);
        let file = dir.path().join("storm.md");
        let text = get_file_content_at_head(file.to_str().unwrap()).unwrap();
        assert_eq!(text.unwrap(), "first\n\n");
    }

    #[test]
    fn parses_https_github_remote() {
        let parsed = parse_github_repo("https://github.com/riff-arkivet/docs.git").unwrap();
        assert_eq!(parsed.0, "riff-arkivet/docs");
        assert_eq!(parsed.1, "https://github.com/riff-arkivet/docs");
    }

    #[test]
    fn parses_ssh_github_remote() {
        let parsed = parse_github_repo("git@github.com:riff-arkivet/docs.git").unwrap();
        assert_eq!(parsed.0, "riff-arkivet/docs");
    }

    #[test]
    fn parses_git_log_author_line() {
        let parsed = parse_file_git_author("Allan\ta@example.com\t2026-06-23T10:00:00+02:00")
            .unwrap()
            .unwrap();
        assert_eq!(parsed.name, "Allan");
        assert_eq!(parsed.email, "a@example.com");
        assert_eq!(parsed.committed_at, "2026-06-23T10:00:00+02:00");
    }

    #[test]
    fn parses_shortlog_line_with_tab() {
        let parsed = parse_shortlog_line("    12\tAllan Asp").unwrap();
        assert_eq!(parsed.commit_count, 12);
        assert_eq!(parsed.name, "Allan Asp");
    }

    #[test]
    fn parses_shortlog_line_with_spaces() {
        let parsed = parse_shortlog_line("     3 Jane Doe").unwrap();
        assert_eq!(parsed.commit_count, 3);
        assert_eq!(parsed.name, "Jane Doe");
    }
}
