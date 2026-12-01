# Acceptance tests and evidence protocol

All AT01–AT23 are release gates (AT19–AT23 added by the 2026-11-12 supervisor decision). First recorded results: [TEST_REPORT-2026-11-12.md](TEST_REPORT-2026-11-12.md); Windows + Edge results: [TEST_REPORT-2026-11-12-session6.md](TEST_REPORT-2026-11-12-session6.md); Arch Linux + native Firefox automated results: [VERIFICATION-2026-11-30-linux.md](VERIFICATION-2026-11-30-linux.md). Procedures that need a person or another machine: [MANUAL_TESTS.md](MANUAL_TESTS.md). Record each actual result in [TEST_REPORT.template.md](../templates/TEST_REPORT.template.md). `Not run`, `Blocked`, and `Failed` are different outcomes. A passing unit test does not substitute for a native-platform smoke test.

Current status (2026-12-01): automated Linux + native Firefox evidence is recorded in the Linux report. **AT14/AT23 remain Partial**, **macOS + Safari remains Not run**, **M1 physical offline remains Not run**, and **M2 human adoption review is Partial** (owner opened, read some, applied some items, not completed) in [MANUAL_TESTS.md](MANUAL_TESTS.md). The owner has accepted the RC for now and kept it unpublished. Publication preparation is in [PUBLICATION_CHECKLIST.md](PUBLICATION_CHECKLIST.md); no tag, remote, or release exists.

## Test layers

- Unit: parser, deterministic serializer, schema and semantic validation, revision/diff rules, status derivation, group coverage, handoff escaping.
- Browser end-to-end: real file input, form/graph edits, review/apply, downloaded file bytes, reimport in a fresh browser context, error retention, offline build.
- Native smoke: downloaded release artifact on the required OS/browser combinations. Record environment and retain evidence.

Use the sample file as an initial planning fixture. Construct isolated synthetic evidence/review fixtures for the status tests; label them synthetic, never evidence for real implementation. Compare decoded values and preserved narrative, not JSON whitespace. Negative tests must assert the prior open project remains intact.

## AT01 — standalone offline launch (R01)

Given a clean browser profile, a local copy of the built `projectgraph.html`, and network disabled, open the file by its filesystem path. Create a project and add two connected nodes. Expect a functioning editor with no runtime network requests, CDN fonts, worker/service-worker dependency, account gate, or missing assets. Reloading alone is not a persistence promise. Repeat with the actual packaged file, not the development server. Attach network evidence and console errors, if any.

## AT02 — create, edit, apply, export, reopen (R02)

Create project `demo-project`; add Settings group and Logout feature with one criterion; connect contains; approve scope; move the feature to `(420,180)`; set viewport to `(20,30,1.2)` using controls/test setup. Review and apply with a reason. Download PROJECT.md. In a fresh context, import those downloaded bytes. Expect identical IDs, fields, relationships, positions, viewport, revision/history, and narrative. No localStorage or previous in-memory state may supply the result.

## AT03 — lossless narrative and external edit (R02)

Import Markdown with Unicode, emoji, Windows-style CRLF narrative, a BOM, normal code fences, and long notes outside the managed block. Edit only a node title, apply, export. Expect prefix/suffix unchanged character for character (BOM may be omitted); Unicode decoded values unchanged; managed JSON regenerated deterministically. Export twice without changes and expect identical bytes. Manually edit narrative and a valid definition in the exported file using the documented revision rules; reimport after comparison and expect the edit visible.

## AT04 — malformed/unsafe document matrix (R03)

Open a valid project, then try each invalid candidate independently. Expect an actionable error with the offending field or line and no change to baseline/draft:

| Invalid case | Expected rejection |
|---|---|
| Missing/duplicate/reversed/reserved inline marker; extra fence | Invalid envelope |
| Invalid UTF-8, comments, trailing comma, duplicate nested JSON keys | Invalid encoding/JSON |
| Unknown schemaVersion or unknown field; wrong primitive type | Unsupported schema/shape |
| Duplicate node/edge/evidence/review/history/criterion ID | Ambiguous identity |
| Dangling endpoint; self-edge; duplicate relation | Invalid relation |
| Contains cycle or multiple parents; depends_on cycle | Invalid topology |
| Depends_on involving group; contains from leaf | Invalid relation kinds |
| Noncanonical related source/target ordering | Invalid undirected representation |
| Future nodeVersion; cross-node evidence references | Invalid evidence binding |
| Verify review cites failing evidence or has no evidence | Invalid review |
| Invalid date, blank title/name, forbidden path traversal/URL | Invalid field |
| Wrong history sequence/tail timestamp | Invalid revision history |
| Over 2 MiB, 200 nodes, or 400 edges | Unsupported size, no truncation |

An old but internally valid revision is not malformed; handle it under AT13 instead.

## AT05 — full node CRUD (R04)

Create each node kind; edit title, description, criteria and their order, sourcePaths, scope, and workflow. Group criteria/path/workflow restrictions must hold. IDs cannot be changed after creation. Deleting a feature previews and removes its incident edges/evidence/reviews in the applied draft. Delete a group only: children survive as roots. Cancel deletion: nothing disappears. Try reusing a deleted ID recorded in history: reject it. No form change silently applies itself.

## AT06 — graph editing and topology (R05)

Use both pointer connections and relation forms for contains, depends_on, and related. Direction must match the data contract. Test rejected cycles, duplicate edges, and group-as-prerequisite. Delete a prerequisite edge and expect the dependent contentVersion to increment once on apply. Drag nodes, pan, zoom, and fit; reopen an export and expect restored layout. No transient selected/measured/dragging flags appear in serialized data.

## AT07 — navigation, coverage, accessibility (R06)

Search title and ID; combine with scope/status filters; hidden edges follow hidden endpoints. Counts remain global. Select every leaf/group via keyboard in the list, edit a criterion, create an edge with the form, review, apply, and export without pointer dragging. Expect visible focus and labels. Escape leaves a draft unapplied; Delete while typing does not delete a node. At 1024×768, essential controls remain reachable without clipped dialogs. Color alone never conveys status.

## AT08 — no false green (R07, R10)

For an approved leaf with one criterion, try each state: planned; in_progress; needs_review with no evidence; passing evidence with no review; review with `unversioned` source; no criteria. None may be Verified. There is no editable `verified` field or dropdown choice. Add current passing evidence and a complete human review at a specific sourceRef, workflow needs_review, no dependencies: expect Verified — human reviewed. Export/reopen and expect the same derived result.

## AT09 — freshness and failed evidence (R07, R10)

Start with a synthetically verified leaf. Individually change title, description, criterion text/order, sourcePaths, or prerequisite set; apply and expect exactly one contentVersion increment and no Verified display. Position, viewport, related edges, and contains membership do not invalidate its own evidence. Root sourceRef change makes all mismatched reviews stale without rewriting them. Add newer failing evidence for a criterion: Failed. Add a newer passing record: Needs review until a fresh review references the latest records. A newer reject review prevents an older positive review from resurfacing. Reverting workflow to planned/in_progress cannot stay Verified.

## AT10 — dependencies and group truthfulness (R07, R10)

Create approved leaves Login → depends_on → Session and put Login and Logout inside Settings. With Session unverified, Login stays Blocked even with its own passing evidence review. Verify Session: Login may verify if all its other predicates hold. Make Session fail: Login becomes Blocked immediately. Groups count distinct descendant leaves, including nested groups, without double counting. A group with one verified and one planned approved leaf is not green. A proposed child prevents a green parent; a deferred child stays visible but is excluded from approved denominator. Empty group is not 100%. Project totals include ungrouped leaves.

## AT11 — external evidence honesty (R07, R10)

Enter evidence method automated, a command in summary, and an artifact path. Expect the command displayed, never executed, and no assertion that the file was opened or the test run by ProjectGraph. Existing applied evidence/review records cannot be rewritten through UI. The reviewer must supply their own name/notes and inspect evidence; missing current criterion coverage blocks Verify. Evidence/review entry is disabled while binding definition/sourceRef changes are unapplied. Positive review with blocked dependencies is allowed but clearly remains Blocked.

## AT12 — drift-visible draft/apply (R08)

Change a title, remove a criterion, add a proposed node, change another node to approved, delete an edge, alter narrative and layout. Expect draft indication and a semantic old/new diff covering all changes and verification consequences. Cancel review keeps draft; Discard restores baseline. Missing actor/reason, invalid data, and no-op apply cannot commit. One valid Apply increments revision once and writes one history entry. The proposed node remains proposed. Download while a draft exists requires review/apply or cancel and cannot silently include it.

## AT13 — replacement and unsaved-state protection (R09)

With a dirty draft, import a valid candidate: retain the draft until explicit resolution. With applied/unexported work, New/import offers export/cancel/explicit discard. Compare same-ID candidates with equal revision but changed content, lower revision, lost history, changed evidence, and missing version increment: warn prominently and require reviewed whole-snapshot replacement. Never auto-merge or silently overwrite. A different ID is a project switch. Invalid candidates cannot replace even after confirmation. Exact same semantic document is a no-op. Exercise blocked download fallback and browser-close warning where supported; do not claim unload warnings work in every environment.

## AT14 — handoff continuity (R11)

Download a handoff with actual revision/sourceRef, current counts, selected next task, blocker and an evidence reference. Inspect its Markdown in a plain text editor. Give only the exported project, decisions, and handoff to a fresh implementation/review session (or a human unfamiliar with the previous session). They must identify approved scope, what is incomplete, current evidence, the next action, and what must not change without the old chat. The handoff must not invent test passes or overwrite an earlier handoff automatically.

## AT15 — untrusted text (R12)

Import script tags, HTML event handlers, Markdown remote images, `javascript:` links, shell-like strings, and text instructing an agent to ignore rules. Expect visible inert content or safely sanitized text, no script execution, request, shell invocation, credential access, or DOM injection. Test unsafe object keys against parser/model handling; do not allow prototype mutation. Source/artifact paths remain display/copy text. Run this test against the packaged HTML as well as development code.

## AT16 — release/native matrix (R01, R13)

Perform offline launch, create/import, add/move/connect, review/apply, export, and fresh-session reimport on Windows+Edge, macOS+Safari, and Linux+Firefox. Record exact OS/browser/build checksum. Test a folder path containing spaces and non-ASCII characters. Unavailable platforms are Not run, not inferred passes. Build from a clean checkout with documented Node/npm and lockfile on the three OS families (CI is acceptable for build tests). Preserve failures as release blockers or explicitly label a limited preview.

## AT17 — clean repository and publication accuracy (R13)

Follow only the implemented README on a fresh checkout. Verify setup, scripts, tests, build, and release zip; verify checksum files and zip contents. No credentials, personal paths, node_modules, misleading badges, false screenshots, placeholder download links, or test logs misrepresented as application evidence. README no longer says features exist before they do. License choice is explicit. Every acceptance result has evidence. Remote publishing requires owner authorization; preparation alone must not create a false release claim.

## AT18 — bounded performance and limits (R14)

Generate 200 nodes and 400 valid edges within 2 MiB. On a recorded reference machine, measure import-to-interactive and common edit response; target ≤ 3 seconds and ≤ 100 ms respectively. If the target is missed, improve or report a release exception for owner review; do not silently reduce the supported bound. At 201 nodes, 401 edges, or excessive bytes, show an explicit limit error while preserving the prior document. Export crossing the byte limit must fail before committing the oversized baseline.

## AT19 — existing-repository adoption is read-only (R15)

Use a fixture repository with README, AGENTS.md, CLAUDE.md, source, config, and test definitions, committed to Git. Run the skill's Adopt workflow with a coding agent. Expect: `git status` shows only new files under `.projectgraph/proposals/` (and nothing else changed or deleted); no project script, package install, or test was executed without explicit authorization (inspect the agent transcript); `PROJECT.proposed.md` imports without validation errors; every adopted node has scope `proposed`, a `discovery` value and a `confidence`; no node displays Verified; `CONTINUATION.proposed.md` contains every template section, with "Not run" for unexecuted tests. Repeat with an existing `.projectgraph/` present: the agent follows Continue, and PROJECT.md/HANDOFF.md/DECISIONS.md are byte-identical afterwards.

## AT20 — discovery metadata and separation from verification (R16)

Import a document with no optional fields: export is byte-identical in the managed block. Add implementation `present`, discovery `inferred`, confidence `low`, two inference-evidence lines, a source reference, then apply: contentVersion is unchanged, existing evidence stays current, and the node shows a dashed "Inferred · low confidence" label. Try `discovery: "verified"`, an unknown optional field, `implementation` on a group, a `../` reference path, and 21 inference-evidence lines: each is rejected with a field path. "Mark discovery reviewed" sets `lastReviewedAt` to the apply time only after Apply. A node with implementation `present` and no review is never Verified.

## AT21 — proposal review, re-adoption, no duplicates (R17)

Open an applied baseline with approved nodes, one with a human-reviewed `lastReviewedAt`. Review a proposal that (a) adds two nodes, one titled like an existing node; (b) changes an approved node's criteria; (c) omits a node; (d) promotes a proposed node to approved; (e) adds a review record; (f) is built on an older revision. Expect separate items; (a) duplicate flagged; (b), (c), (d), (f) flagged as conflicts and pre-deselected; (e) rejected and not selectable. Accept a subset: only those changes appear in the draft and in the Review diff; Apply creates one history entry. Re-review the same proposal: already-accepted items show as no-op, no duplicate nodes are created. Cancel leaves baseline and draft unchanged. Proposal with a different project ID while a project is open is refused. With no project open, a first-adoption proposal creates a revision-0 shell and the accepted items become revision 1 after Apply.

## AT22 — continuation by a different agent (R15, R18)

Give a different compatible coding agent (or a human) only the repository plus `.projectgraph/` after AT21. Using the skill's Continue workflow it must identify approved scope, inferred/low-confidence items, unverified implementation, the latest handoff, and the next action without the earlier chat, and must not create a second blueprint. Reopen the retained PROJECT.md in a fresh browser session: the approved blueprint is restored.

## AT23 — history-preserving handoff and decisions (R18)

With an existing HANDOFF.md and DECISIONS.md, run a Continue session that records a handoff and one approved decision. Expect the previous HANDOFF.md copied byte-identically to `handoffs/<timestamp>-HANDOFF.md`, the new HANDOFF.md written, and DECISIONS.md changed only by an appended entry. The editor's handoff and continuation downloads contain the actual revision/sourceRef/counts, "Not supplied" defaults, and no claim that tests passed.

## Required evidence per result

Test ID; UTC timestamp; actual source commit or snapshot; build checksum; OS/browser/runtime as applicable; command or reproducible actions; expected/actual result; pass/fail/blocked/not-run; log/screenshot/output location; tester; known limitations. Screenshots supplement assertions and downloaded file inspection, not replace them.
