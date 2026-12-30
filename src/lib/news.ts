import type { HelpTopic } from "./help";

/** The published versions in CHANGELOG.md, newest first. */
export function newsTopics(changelog: string): HelpTopic[] {
  return changelog
    .split(/^## /m)
    .slice(1)
    .map((version) => {
      const end = version.indexOf("\n");
      // One level down: the version itself is a heading in the dialog.
      return { title: version.slice(0, end).trim(), text: version.slice(end).trim().replace(/^### /gm, "#### ") };
    })
    .filter(({ title }) => title !== "Unreleased");
}
