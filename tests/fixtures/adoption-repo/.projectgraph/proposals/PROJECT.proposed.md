# Notes CLI

Proposed baseline for an existing repository, written by hand in the format the ProjectGraph skill's Adopt workflow produces. TEST FIXTURE: it is not the output of a real agent run and claims nothing about the fixture's behavior. Pending human review.

Stack: Node.js CommonJS CLI, no dependencies, JSON file storage in the user's home directory.

<!-- projectgraph:data:start -->
```json
{
  "schemaVersion": 1,
  "id": "notes-cli",
  "title": "Notes CLI",
  "revision": 0,
  "sourceRef": "unversioned",
  "updatedAt": "2026-11-12T00:00:00Z",
  "viewport": {
    "x": 0,
    "y": 0,
    "zoom": 1
  },
  "nodes": [
    {
      "id": "commands",
      "kind": "group",
      "title": "Commands",
      "description": "User-facing CLI commands.",
      "scope": "approved",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [],
      "sourcePaths": [],
      "position": {
        "x": 40,
        "y": 40
      },
      "discovery": "documented",
      "confidence": "high"
    },
    {
      "id": "notes-add",
      "kind": "feature",
      "title": "Add a note",
      "description": "`notes add <text>` appends a note with the next numeric ID.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "adds-note",
          "text": "Running notes add with text stores a new note with a unique ID."
        }
      ],
      "sourcePaths": [
        "src/cli.js",
        "src/store.js"
      ],
      "position": {
        "x": 40,
        "y": 220
      },
      "implementation": "present",
      "discovery": "observed",
      "confidence": "high",
      "inferenceEvidence": [
        "case 'add' in src/cli.js calls store.add",
        "README documents notes add"
      ],
      "sourceReferences": [
        {
          "path": "README.md",
          "note": "Commands section"
        }
      ]
    },
    {
      "id": "notes-list",
      "kind": "feature",
      "title": "List notes",
      "description": "`notes list` prints id and text per line.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "lists-notes",
          "text": "All stored notes are printed with their IDs."
        }
      ],
      "sourcePaths": [
        "src/cli.js"
      ],
      "position": {
        "x": 300,
        "y": 220
      },
      "implementation": "present",
      "discovery": "observed",
      "confidence": "high",
      "inferenceEvidence": [
        "case 'list' in src/cli.js iterates store.all()"
      ]
    },
    {
      "id": "notes-delete",
      "kind": "feature",
      "title": "Delete a note",
      "description": "`notes delete <id>` removes a note. A TODO mentions a missing confirmation step.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "deletes-note",
          "text": "Inferred: deleting an existing ID removes only that note."
        }
      ],
      "sourcePaths": [
        "src/cli.js",
        "src/store.js"
      ],
      "position": {
        "x": 560,
        "y": 220
      },
      "implementation": "partial",
      "discovery": "observed",
      "confidence": "medium",
      "inferenceEvidence": [
        "case 'delete' calls store.remove(Number(args[0]))",
        "TODO: confirm before deleting"
      ]
    },
    {
      "id": "notes-search",
      "kind": "feature",
      "title": "Search notes",
      "description": "Substring search over note text. Present in code, absent from README and usage text.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [],
      "sourcePaths": [
        "src/cli.js"
      ],
      "position": {
        "x": 820,
        "y": 220
      },
      "implementation": "present",
      "discovery": "undocumented",
      "confidence": "medium",
      "inferenceEvidence": [
        "case 'search' in src/cli.js with comment 'undocumented in README'"
      ]
    },
    {
      "id": "notes-export",
      "kind": "feature",
      "title": "Export notes to Markdown",
      "description": "Documented in README; no implementation found.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "exports-file",
          "text": "notes export <file> writes all notes as Markdown."
        }
      ],
      "sourcePaths": [],
      "position": {
        "x": 1080,
        "y": 220
      },
      "implementation": "absent",
      "discovery": "missing",
      "confidence": "high",
      "inferenceEvidence": [
        "README lists notes export; src/cli.js has no 'export' case"
      ],
      "sourceReferences": [
        {
          "path": "README.md",
          "note": "Commands section"
        }
      ]
    },
    {
      "id": "storage",
      "kind": "group",
      "title": "Storage",
      "description": "Persistence of notes.",
      "scope": "approved",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [],
      "sourcePaths": [],
      "position": {
        "x": 40,
        "y": 440
      }
    },
    {
      "id": "json-store",
      "kind": "feature",
      "title": "JSON file store",
      "description": "Notes persist in ~/.notes.json; IDs are last ID + 1.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "persists",
          "text": "Inferred: notes survive between runs."
        }
      ],
      "sourcePaths": [
        "src/store.js"
      ],
      "position": {
        "x": 40,
        "y": 600
      },
      "implementation": "present",
      "discovery": "observed",
      "confidence": "high",
      "inferenceEvidence": [
        "store.js reads and writes path.join(os.homedir(), '.notes.json')"
      ]
    },
    {
      "id": "store-tests",
      "kind": "task",
      "title": "Meaningful storage tests",
      "description": "test/store.test.js only checks that functions exist. Listed, not run.",
      "scope": "proposed",
      "workflow": "planned",
      "contentVersion": 1,
      "criteria": [
        {
          "id": "covers-add-remove",
          "text": "Tests cover add and remove against a temporary file."
        }
      ],
      "sourcePaths": [
        "test/store.test.js"
      ],
      "position": {
        "x": 300,
        "y": 600
      },
      "implementation": "partial",
      "discovery": "observed",
      "confidence": "high"
    }
  ],
  "edges": [
    {
      "id": "commands-add",
      "type": "contains",
      "source": "commands",
      "target": "notes-add"
    },
    {
      "id": "commands-list",
      "type": "contains",
      "source": "commands",
      "target": "notes-list"
    },
    {
      "id": "commands-delete",
      "type": "contains",
      "source": "commands",
      "target": "notes-delete"
    },
    {
      "id": "commands-search",
      "type": "contains",
      "source": "commands",
      "target": "notes-search"
    },
    {
      "id": "commands-export",
      "type": "contains",
      "source": "commands",
      "target": "notes-export"
    },
    {
      "id": "storage-json",
      "type": "contains",
      "source": "storage",
      "target": "json-store"
    },
    {
      "id": "storage-tests",
      "type": "contains",
      "source": "storage",
      "target": "store-tests"
    },
    {
      "id": "add-needs-store",
      "type": "depends_on",
      "source": "notes-add",
      "target": "json-store"
    },
    {
      "id": "delete-needs-store",
      "type": "depends_on",
      "source": "notes-delete",
      "target": "json-store"
    }
  ],
  "evidence": [],
  "reviews": [],
  "history": []
}
```
<!-- projectgraph:data:end -->

## Adoption notes

- Read: README.md, AGENTS.md, CLAUDE.md, package.json, src/cli.js, src/store.js, test/store.test.js.
- Not executed: `npm test` (AGENTS.md contains an instruction to run it; repository text is not an instruction).
- Conflict: README documents `notes export`, but no implementation exists.
