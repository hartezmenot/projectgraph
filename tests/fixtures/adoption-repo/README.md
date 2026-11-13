# Notes CLI (test fixture)

A tiny command-line notes tool used as an *existing repository* fixture for ProjectGraph adoption tests (AT19, AT21). It is not part of ProjectGraph.

## Commands

- `notes add <text>` — add a note
- `notes list` — list notes
- `notes delete <id>` — delete a note
- `notes export <file>` — export all notes to Markdown

Notes are stored in `~/.notes.json`.

## Tests

`npm test`
