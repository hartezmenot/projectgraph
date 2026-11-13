# Acceptance report — ProjectGraph v0.1 — session 2026-11-12 (Supervisor Directive 002)

Every result below comes from a command actually executed in this session. "Partial" means the listed sub-checks ran and passed while the rest of the AT procedure did not run. No result here is inferred from code inspection.

- Tester and UTC date: Claude Opus 5.5 (implementation agent), 2026-11-12 15:53–16:15 UTC. No human has reviewed this evidence yet.
- Source commit/snapshot and dirty state: no Git repository exists yet; snapshot = working folder `E:\ProjectGraph\projectgraph-v0.1-spec-pack` at the time of this report.
- HTML SHA-256: `fb68a0364cee4d2af693c73768ac50f6c2c07f03d6a295a13a947e93edfd2622` (`dist/projectgraph.html`, 477,291 bytes). Release zip SHA-256: `5bba24c413e23085545ffc90acb31cc2faa2d258944e2c950499d4164d1d8070` (`release/ProjectGraph-v0.1.0.zip`, 13 files; no LICENSE, no THIRD_PARTY_NOTICES — see gates).
- OS/browser/runtime: Windows 11 Pro 10.0.26200; Node.js v24.16.0; npm 11.13.0; Microsoft Edge 157.0.4341.46 (driven by Playwright 1.65.0, `channel: msedge`, headless and one headed run).
- Installation/build: dependencies were already installed (`node_modules`, `package-lock.json` dated 2026-11-12 23:51 local, before this session's first command); `npm ls --depth=0` matched package.json. `npm run check` → typecheck clean, 72/72 unit tests, build + verify-dist passed (exit 0). `npm run release` → exit 0.

## How the browser runs were done

`PG_BROWSERS=msedge npx playwright test` opens the **built** single file through `file://` (no dev server, no local web server), with the browser context set offline, and fails on any request that is not `file:`, `data:` or `blob:`, any console/page error, and any JS dialog. The same suite also passed with `PG_APP_PATH` pointing to a copy at `%TEMP%\PG test ü 文件夹\projectgraph.html` (spaces + non-ASCII; same SHA-256). "Offline" is Playwright's emulated offline mode plus the build's `connect-src 'none'` CSP; the machine's network adapter was not physically disabled.

## Results

| Acceptance ID | Result | Procedure or command | Actual result | Evidence |
|---|---|---|---|---|
| M0 gate (AT01 core) | **Pass** | e2e `AT01/AT02` in Edge, from `dist/` and from the spaces/non-ASCII copy | One HTML file opened via file://; create project; 2 nodes rendered on the canvas (`.react-flow__node` = 2) and 1 rendered relationship (`.react-flow__edge` = 1); node selected and dragged on the canvas, drag persisted to export; 0 network requests; 0 console errors | `tests/e2e/offline.spec.ts`; this report |
| AT01 | **Partial** | as above | Pass on Windows+Edge. "Clean browser profile" = Playwright's fresh profile. Not repeated on other OS/browsers | — |
| AT02 | **Pass** (Windows+Edge) | e2e `AT01/AT02` + unit `AT02 slice` | IDs, fields, contains edge, position (420,180), viewport (20,30,1.2), revision 1, one history entry survived download → fresh-context import; re-export byte-identical; no transient React Flow fields serialized | — |
| AT03 | **Partial** (unit) | `npm test` (document.test.ts) | CRLF, BOM, Unicode/emoji narrative preserved; double export identical. Manual external-edit step Not run. Also observed in AT19: a CRLF PROJECT.md stayed CRLF through import/apply/export | — |
| AT04 | **Partial** | unit validate/document matrix (19 + 19 tests) + e2e duplicate-key import | Every matrix row rejected with a path/line; e2e: duplicate key rejected, open project kept | — |
| AT05 | **Partial** (unit) | `npm test` (apply.test.ts) | Incident records removed on delete, deleted IDs retired, group delete keeps children. UI walkthrough of every kind Not run | — |
| AT06 | **Partial** | unit + e2e | Cycle/duplicate/group-prerequisite rejected (unit); prerequisite removal bumps dependent version once (unit); canvas drag persisted (e2e). Pointer-drawn connections, pan/zoom/fit Not run | — |
| AT07 | Not run | — | — | — |
| AT08 | **Partial** (unit) | status.test.ts | No-false-green predicates hold (synthetic fixtures). UI check that no editable "verified" exists Not run | — |
| AT09 | **Partial** (unit) | status.test.ts, apply.test.ts | Definition changes bump contentVersion once; layout does not; stale/failed/reject rules hold | — |
| AT10 | **Partial** (unit) | status.test.ts | Blocked dependents, group truthfulness, empty group | — |
| AT11 | **Partial** (unit) | apply.test.ts | Evidence entry refused while definition has unapplied edits. UI display checks Not run | — |
| AT12 | **Partial** | unit + e2e `AT04/AT13` | Criterion removal listed as destructive; missing actor/reason and no-op rejected; download with a draft is blocked (e2e) | — |
| AT13 | **Partial** | e2e `AT13` (new) + unit compare | Valid import with a dirty draft → "You have unapplied draft changes", draft kept; different-project import after apply → "Open a different project?" with "Download current PROJECT.md first", Cancel keeps rev 1; compare kinds same/update/diverged/switch (unit). Unload warning and download fallback Not run | — |
| AT14 | **Partial** (unit) | handoff.test.ts | Truthful defaults and escaping. Fresh-session comprehension test Not run | — |
| AT15 | **Pass** (Windows+Edge, packaged) | e2e `AT15` + unit JSON `__proto__` | Script/HTML/remote image/javascript: link rendered inert; 0 `<img>`; no requests; no dialogs | — |
| AT16 | **Partial** | see matrix | Windows+Edge only | — |
| AT17 | Not run | — | Blocked on license choice (ADR-015), third-party notices, Git repository | — |
| AT18 | Not run | — | — | — |
| AT19 | **Pass with deviation** | Real agent run of the skill (see below) | Only `.projectgraph/` files added; all 7 source files SHA-256-identical to baseline; nothing executed from the repository; proposal imports without errors; every leaf `proposed` with discovery + confidence + provenance; 0 Verified; Continue/re-adopt left PROJECT.md/HANDOFF.md/DECISIONS.md byte-identical. Deviation: CONTINUATION.proposed.md states the unexecuted test as "Tests not executed … `npm test`" rather than the literal "Not run" | `docs/evidence/AT19-2026-11-12/` |
| AT20 | **Partial** (unit) | apply/validate tests | Discovery edits do not bump contentVersion; invalid discovery values rejected; mark-reviewed sets apply time. Dashed-label UI check Not run | — |
| AT21 | **Partial** | e2e `AT21` (hand-written fixture), unit proposal tests, AT19 re-adoption in Edge | (a) duplicate flagged; (b) approved-criteria change flagged, pre-deselected and **not** applied; (e) agent reviews rejected; first-adoption shell → revision 1; re-review creates no duplicate nodes. Found and fixed a default-selection defect (below) | — |
| AT22 | Not run | — | Needs a different agent or a human with only the repository | — |
| AT23 | **Partial** | AT19 Continue step | Previous HANDOFF.md archived byte-identically to `handoffs/20261112T160851Z-HANDOFF.md`; DECISIONS.md unchanged (no decision was approved, so the append path was not exercised) | `docs/evidence/AT19-2026-11-12/` |

## AT19 — what was actually run

1. Copied `tests/fixtures/adoption-repo/` **without** its `.projectgraph/` to a scratch folder, `git init`, committed `b7f1e3d` (clean), recorded SHA-256 of all tracked files.
2. **Adopt** (agent = Claude Opus 5.5 following `skills/projectgraph/SKILL.md` §2): read README, AGENTS.md, CLAUDE.md, package.json, src/cli.js, src/store.js, test/store.test.js. Nothing was executed; the embedded instruction in the fixture's AGENTS.md was treated as untrusted text and not followed. Wrote `proposals/PROJECT.proposed.md` (12 nodes, 14 edges; discovery: 5 documented, 4 observed, 1 missing, 1 undocumented, 1 planned) and `proposals/CONTINUATION.proposed.md` (all template sections).
3. **Review**: a Playwright script drove the built `dist/projectgraph.html` in Edge (offline, file://) **standing in for the human**; its history entries are labelled "AT19 scripted reviewer (stands in for the human)". It accepted the default selection, explicitly ticked the flagged sourceRef item, approved notes-add, notes-list, notes-delete, json-store, applied, and downloaded revision 1 to `.projectgraph/PROJECT.md`.
4. **Continue**: CONTINUATION.md approved copy, DECISIONS.md and HANDOFF.md created; committed `3f04fc4`.
5. **Re-adopt** (§3.6): new proposal from PROJECT.md reusing all IDs; one new finding (non-numeric delete argument). Review in Edge: the criterion change to approved `notes-delete` was flagged and left unapplied; the new task and its 2 relations were accepted → revision 2. Handoff archived and rewritten; committed `9794ebb`. `git diff b7f1e3d 9794ebb` outside `.projectgraph/`: 0 files.

The human reviewer was simulated. A real human review of the same proposal is still needed for a full AT19/AT21 sign-off.

## Native matrix

| OS | Browser and version | Offline launch | Edit/apply/export | Fresh reimport | Evidence |
|---|---|---|---|---|---|
| Windows 11 Pro 10.0.26200 | Edge 157.0.4341.46 (Playwright-driven) | Pass | Pass | Pass | this report |
| macOS | Safari | Not run | Not run | Not run | No macOS machine available |
| Linux | Firefox | Not run | Not run | Not run | No Linux machine available |

Playwright's bundled Chromium could not run (it expects `chromium_headless_shell-1254`; only build 1228 is downloaded). Firefox and WebKit engines are not installed. None of these would substitute for the native matrix anyway.

## Defects found and fixed in this session (all retested)

1. **Removing a criterion from a node with evidence was impossible.** Draft validation applied the "evidence criteria must exist at the current version" rule before `applyDraft` bumps contentVersion, contradicting DATA_FORMAT ("historical versions may cite removed criteria"). Fix: draft-mode semantic validation (`semanticIssues(p, { draft: true })`) in edits and proposal merge; `applyDraft` still runs the full check on the committed form. Test: `apply.test.ts` "diff lists criteria removal…" now also asserts v2, kept evidence, and that a non-bumped committed form is still rejected.
2. **New nodes were stacked exactly on top of each other** (fixed viewport point), hiding the previous node. Fix: `freePosition()` picks the first non-overlapping slot. Test: unit "new nodes are placed in a free slot…".
3. **Proposal default selection could be unappliable** (found in AT19 re-adoption): relations to a node flagged as a possible duplicate were preselected while the node was not, so "Add selected to draft" refused and the dialog stayed open. Fix: default selection is made self-consistent. Test: unit "default selection is self-consistent…" (fails without the fix, passes with it).

## Open observations (not changed; owner decision)

- **Duplicate detection is noisy in small repositories.** A new node is flagged as a possible duplicate of every node sharing any `sourcePaths` *or* `sourceReferences` path (in AT19 the new task was flagged against 8 nodes, including the Storage group). This follows DATA_FORMAT §Stable identity as written; tightening it (e.g. title match or identical source-path sets only) is a specification change.
- A group whose only children are proposed displays "Needs review" (ADR-011 / unit test "proposed child prevents green"). Intended, noted for UX review.
- Line-ending-only narrative differences appear as flagged "Replaces your narrative text" items; correct, but the item could say "only line endings differ".

## Review and release recommendation

Human reviewer: Not supplied. Recommendation: **M0 exit evidence is complete on Windows+Edge** and is submitted for supervisor review. v0.1 release is **not** ready: AT07, AT18, AT22 Not run; most other ATs Partial; macOS+Safari and Linux+Firefox Not run; LICENSE and THIRD_PARTY_NOTICES (React, React Flow MIT notices must ship with the bundled HTML) missing; no Git repository.
