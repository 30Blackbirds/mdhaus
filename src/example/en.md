# Start here

This is a folder on your Mac with six short pages. Change whatever you like: nothing here can break.

**On the left you see the files, in the middle you write, and next to it you see the result.** Try it: write your name after the colon.

My name is:

## The pages

- [[2 Write and save]]
- [[3 Links and tags]]
- [[4 Tables and diagrams]]
- [[5 Colors]]
- [[6 Git and AI]]

Click a link in the preview to open the page.

## When you are ready

- {folder.open}: open a folder of your own.
- {help.palette}: find any function and any file.
- {help.guide}: read about everything mdHaus can do.
- {help.example}: come back here. Your changes are kept. If you delete a page, it comes back the way it was.

# Write and save

Markdown is plain text with a few signs. The signs are gone in the preview.

## The most used signs

- `**bold**` becomes **bold**
- `*italic*` becomes *italic*
- `## Heading` makes a heading
- `- ` starts a list

> A line that starts with `>` is a quote.

## Try it

1. Write `/` on the empty line below, and choose something from the list.
2. Look at the lamp by the file name. It shows that the file is not saved.
3. Save with {file.save}.

Write here:

## See what you changed

{document.diff} shows your changes since you last saved.

Next: [[3 Links and tags]]

# Links and tags

## Links between notes

Write two square brackets and the name of a note: [[2 Write and save]]. mdHaus suggests names while you type.

You can also choose the text of the link: [[4 Tables and diagrams|see a diagram]].

The panel on the right shows which notes link to this one. Open it with {document.backlinks}.

## Tags

A tag is a word with a hash sign in front: #example #music

{folder.tags} shows all tags in the folder. Choose one to see only the files that have it.

## Search

{document.searchAll} finds text in every file of the folder. Search for "drums" and see which page comes up.

Next: [[4 Tables and diagrams]]

# Tables and diagrams

## Tasks

- [x] Tune the guitar
- [ ] Set up the drums
- [ ] Write the set list

## Table

| Song | Key | Minutes |
| --- | --- | ---: |
| Opening | A minor | 4 |
| Ballad | G major | 6 |
| Encore | E major | 3 |

## Diagram

Change a word in the diagram and watch the drawing follow.

```mermaid
graph LR
  A[Idea] --> B[Rehearsal]
  B --> C{Does it work?}
  C -->|Yes| D[Concert]
  C -->|No| B
```

## Formula

The frequency of a tone, $n$ semitones above A:

$$
f = 440 \cdot 2^{n/12}
$$

#music

Next: [[5 Colors]]

# Colors

A color in code gets a swatch: `#3b82f6` and `rgb(220 38 38)`.

## A palette

:::colors
#1e1b4b #4338ca #818cf8 #fbbf24 #fef3c7
:::

## A table of colors

:::colors
| Color | Token | Purpose |
| --- | --- | --- |
| #4338ca | stage | Buttons and links |
| #fbbf24 | spotlight | What should stand out |
| #1e1b4b | night | Background |
:::

Change a value and see the color change.

Next: [[6 Git and AI]]

# Git and AI

## Send text to your AI

Select a few lines and choose {ai.send}. The first time, mdHaus asks which AI you use. mdHaus does not send anything itself: you paste the text.

## Keep versions with Git

Git keeps every version of your files, and GitHub shares them with others. This folder is not a Git repository, so try it with one of your own:

- {folder.newDocs}: start a new repository for documentation.
- {folder.openFromGithub}: get one you already have.
- {git.publish}: put the folder you have open on GitHub.

## Share a page

- {export.pdf}: save the page as a PDF.
- {export.html}: save it as a web page.

## Now it is your turn

{folder.open} opens a folder of your own. You can always come back with {help.example}.
