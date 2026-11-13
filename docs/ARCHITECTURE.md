# Architecture

## Baseline decision

Use a static browser application with TypeScript, React, React Flow (`@xyflow/react`), and Vite for development. Produce one HTML file with embedded scripts, styles, and icons for distribution. No runtime Node, Python, server, filesystem service, network, or account is required for end users. Node/npm are development dependencies only.

Prove the distributable in M0. A normal multi-file Vite build with relative paths alone is not sufficient proof of `file://` compatibility. The builder may use a maintained inlining tool or a small deterministic bundling step. All required assets must be embedded; avoid dynamic imports, network fonts, workers, service workers, and runtime fetch. If bundling requires an architecture change, document it before substituting a server-based experience.

## Data flow

```mermaid
flowchart LR
  M[PROJECT.md on disk] -->|explicit file picker| P[Envelope parser]
  P --> V[Schema and semantic validation]
  V --> B[Applied baseline]
  B --> D[Editable draft]
  D --> C[Semantic diff and human review]
  C -->|Apply| B
  B --> S[Markdown serializer]
  S -->|download| M
  D --> G[Graph and list views]
  B --> H[Handoff Markdown export]
  E[External test evidence] -->|manual entry| D
```

## Suggested repository after implementation

```text
src/
  domain/       types, schema validation, semantic rules, status, diff, revisions
  document/     envelope parser, serializer, handoff renderer
  state/        baseline/draft reducer and view state
  ui/           graph adapter, list, inspector, review dialog, errors
  platform/     file input, Blob downloads, unload warning
tests/
  unit/         parser, semantics, state, status, round trips
  e2e/          real editing/import/download/reload user journeys
scripts/        portable build/packaging helpers if needed
dist/           generated projectgraph.html; do not commit build intermediates
```

These paths are implementation guidance, not required public APIs. Keep the domain layer independent of React Flow and the filesystem. Do not build an adapter registry or speculative backend.

## Domain boundaries

| Boundary | Required responsibility |
|---|---|
| `parseDocument(bytes)` | Enforce size, UTF-8, envelope, unique JSON keys; return prefix/data/suffix or typed errors |
| `validateProject(data)` | Schema plus references, graph topology, revisions and evidence invariants |
| `deriveStatus(project, nodeId)` | Pure result with display status, reasons, evidence freshness and dependency blockers |
| `diffProject(base, draft)` | Stable human-readable domain changes, no transient UI noise |
| `applyDraft(base, draft, actor, reason, time)` | Validate, normalize content versions, append one history entry, increment document revision |
| `serializeDocument(envelope, data)` | Deterministic JSON; preserve Markdown prefix and suffix |
| `createHandoff(data, context)` | Honest Markdown snapshot and continuation fields |
| Graph adapter | Map domain nodes/edges to React Flow; never persist selection/measured dimensions |

Names are illustrative; behavior is normative. Represent errors with field/file paths and a readable explanation. Keep the last valid baseline until a complete candidate validates.

## State and persistence

Keep an immutable applied baseline, an editable draft, and view-only selection/search state. The editor never mutates the baseline while a form is invalid. Layout and viewport changes are draft changes too, but do not invalidate evidence.

Import establishes a baseline only after successful validation and any replacement decision. Apply updates the in-memory baseline, not disk. Export serializes the applied baseline; if a draft exists, first offer Review/apply or Cancel. There is no implicit apply during export. Handoff export likewise uses the applied baseline.

Do not implement durable browser autosave in v0.1. Browser memory is disposable; exported Markdown is the recovery mechanism. Provide clear unsaved/draft indicators and an unload warning where the browser supports it. After requesting a download, say “Download requested — place the file in your project folder”; do not say “Saved to repository.”

No file watchers, read permissions retained across sessions, or silent reloads. A user explicitly selects the edited file to reload. Same-project comparisons use project ID and revision plus semantic comparison, never filename alone. There is no automatic merge or last-writer-wins synchronization.

## Packaging and development contract

Pin compatible dependency versions and commit `package-lock.json`. Record the tested Node and npm versions in the implemented README and `package.json` engines. Do not guess versions from this pack or use unpinned “latest” in reproducible commands.

The implemented package scripts MUST provide `dev`, `typecheck`, `test`, `test:e2e`, `build`, and `check` (typecheck + noninteractive unit tests + build). `npm ci` is the clean install path once the lockfile exists. Use JavaScript build helpers rather than shell-specific `cp`, `rm`, `sed`, or shell environment-variable assignment. Browser install steps, if required for tests, must be documented separately from end-user usage.

`build` must produce `dist/projectgraph.html`; the release zip includes it plus a quick start, example memory, notices/license, and SHA-256 checksums. Inspect the built HTML for external assets and perform a real offline load test. Avoid source maps or dev-only code in the end-user artifact unless deliberately included and documented.

## Content handling

Render narrative/descriptions as plain text or sanitized Markdown with raw HTML disabled and remote images disabled. Source paths are display/copy text, not filesystem links the app reads. Evidence artifact paths are references, not proof of existence. Do not use `eval`, a shell, remote URL fetching, or dynamic code from imported files. JSON properties are assigned through explicit typed models; do not spread arbitrary input onto DOM elements or unsafe object prototypes.

## Compatibility

Schema version 1 is independent of product v0.1.0. Unknown schema versions are rejected with the original file untouched. Future migrations require explicit preview/export to a new file and their own tests. Do not persist React Flow's internal object format as a future migration obligation.

The technical references in [SOURCES.md](SOURCES.md) informed this design. They do not replace release testing or promise future dependency compatibility.
