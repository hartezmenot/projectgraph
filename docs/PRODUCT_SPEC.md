# Product specification

Target: v0.1.0. MUST means release-blocking. SHOULD permits a documented equivalent. Deferred means do not build for this release unless the owner explicitly changes scope.

## Purpose

Help a person see what a project contains, what is missing, what has evidence, and what another agent should do next. The blueprint remains useful after a session ends, a model changes, or the graph UI is replaced. Humans direct requirements; agents can help edit the portable files in an existing coding environment.

The UI manages a project plan, not the project source tree. It neither discovers missing features automatically nor proves source code correctness. The owner or agent enumerates features and criteria; the graph exposes that declared coverage.

ProjectGraph must also adopt projects that existed before it was installed (owner decision 2026-11-12, ADR-016–ADR-022). Installing the skill never requires restarting development, restructuring the repository, or recreating documentation. The user's existing coding agent performs repository discovery under the skill; the editor reviews, corrects, and records the result.

## Required capabilities

| ID | Requirement | Acceptance |
|---|---|---|
| R01 | Offline, self-contained HTML distribution usable on Linux, macOS, Windows | AT01, AT16 |
| R02 | Create a project, import valid Markdown, preserve narrative, export and reopen | AT02, AT03 |
| R03 | Validate envelope, schema, IDs, references, relations, and cycles; fail without data loss | AT04 |
| R04 | Add/edit/delete feature, task, and group nodes, criteria, descriptions, source paths | AT05 |
| R05 | Add/delete typed edges; move nodes; pan/zoom/fit; persist positions and viewport | AT06 |
| R06 | Show node details, search/filter, legend, counts, and a keyboard-operable list | AT07 |
| R07 | Separate scope approval, workflow, verification, and dependency readiness | AT08–AT11 |
| R08 | Make domain changes drafts; show a semantic diff and require human apply | AT12 |
| R09 | Warn on replacing/discarding an unsaved state; manual reload without silent merging | AT13 |
| R10 | Record external evidence and human review; stale/failed/unverified never appear verified | AT08–AT11 |
| R11 | Download a truthful Markdown handoff snapshot and provide decision/handoff templates | AT14 |
| R12 | Treat imported content as data; no executing commands, HTML, or loading remote resources | AT15 |
| R13 | Source, setup, tests, examples, limitations, license decision, release checklist | AT16, AT17 |
| R14 | Bounded supported graph with responsive editing and actionable limit errors | AT18 |
| R15 | Skill workflows Initialize, Adopt, Continue; existing `.projectgraph/` is continued, never replaced; adoption is read-only for existing files | AT19, AT22 |
| R16 | Optional discovery metadata (implementation, discovery basis, confidence, inference evidence, source references, last reviewed) editable and visibly distinct from verification | AT20 |
| R17 | Item-level proposal review: additions, changes, omissions, conflicts, possible duplicates; selected items enter the draft; nothing applies silently | AT21 |
| R18 | CONTINUATION.md contract and editor-generated continuation/handoff snapshots; handoffs and decisions never overwritten without authorization | AT14, AT23 |

## Core journey

Create/import → inspect declared scope → add a missing feature as proposed → review the change → approve its scope when intended → implement outside ProjectGraph → enter evidence → human reviews evidence → graph derives current status → export memory and handoff → resume elsewhere.

Existing-project journey (ADR-019): the user asks their coding agent to adopt the repository using the ProjectGraph skill → the agent inspects the repository read-only and writes `proposals/PROJECT.proposed.md` and `proposals/CONTINUATION.proposed.md` → the human opens the proposal in the editor, selects the items to accept, corrects them, approves scope where intended, applies, and downloads PROJECT.md → the human approves CONTINUATION.md → later sessions use the Continue workflow, and re-adoption produces a new proposal reviewed the same way.

The user can manually approve a feature in one apply action; an additional approval bureaucracy is unnecessary. An agent modifying a file outside the app must preserve the same scope and evidence rules. The app cannot stop a filesystem writer from falsifying records; it must not advertise tamper-proof enforcement.

## Exact release boundary

Included: one open project, three node kinds, three relation types, editable fields, manual statuses, discovery metadata, evidence and review forms, drift-visible change review, item-level proposal review, one selected node inspector, list/search/filter, basic graph controls, downloadable Markdown, handoff and continuation snapshots, import validation, empty/error states, the ProjectGraph skill (Initialize/Adopt/Continue), documentation, and tested release packaging.

Deferred: chat, login, subscription reuse, API keys, providers, MCP, CLI commands, servers, watchers, database, native filesystem permissions, source scanning inside the editor (agents scan under the skill), executing tests, remote repositories, automatic Git commits, teams, simultaneous writers, merge UI, undo history beyond discard-current-draft, auto-layout, nested canvas groups, animation, PDF/image export, themes, mobile, auto-start skill hooks, installers, and background tasks.

No hidden login or AI prerequisites may appear in the UI. A missing harness is irrelevant to opening and editing a project.

## Scale and platform target

Support at least 200 nodes and 400 edges within a 2 MiB UTF-8 Markdown file. JSON Schema sets these explicit v0.1 limits. Reject larger files or collections with an actionable message; never truncate. Desktop viewport target is at least 1024×768. Full mobile support is deferred.

Release testing covers Windows + Edge, macOS + Safari, and Linux + Firefox using stable browser versions available when testing. Record exact OS, browser, and hardware versions. Chromium-based automated tests add regression coverage; a simulated browser engine is not evidence of native OS testing. Other combinations may work but are not claimed as tested.

## Definition of complete

All R01–R18 behavior exists; all release-blocking acceptance cases pass with evidence; exported Markdown reopens identically in a clean session; every required native platform has a recorded smoke test; the README describes only shipped functionality. A partially tested build can be an explicitly labeled preview, not the completed v0.1.0 release.
