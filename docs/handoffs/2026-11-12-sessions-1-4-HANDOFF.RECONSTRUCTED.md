> **RECONSTRUCTED — not an original archive.** The HANDOFF.md written in sessions #1–#4 was overwritten in session #5 before a copy was taken. This text was reproduced afterwards from the content read at the start of session #5. The wording is believed to match, but byte-identity is not guaranteed and no original copy survives. Do not cite it as an original document.

# Handoff — ProjectGraph v0.1 / session 2026-11-12 (reconciliation + source)

## Resume first

- Project: ProjectGraph v0.1.0 (product), data schema 1, contract edition 1.1.
- Current task: M0 exit evidence. Source for M0–M3a is written but **has never been compiled or run**.
- **Next action:** in `E:\ProjectGraph\projectgraph-v0.1-spec-pack`, run `npm install`, then `npm run typecheck` and fix compile errors; then `npm test`; then `npm run build`; then open `dist/projectgraph.html` from disk with the network disabled and run `PG_BROWSERS=msedge npm run test:e2e` (PowerShell: `$env:PG_BROWSERS='msedge'; npm run test:e2e`). Record every result in this file.
- Stop/decision condition: none for accepted work. Owner decisions still pending only for license, GitHub repository/account, and remote publication (ADR-015).

## Session 2026-11-12 #3 ("continue") — still blocked

`node --version; npm --version; Get-ChildItem …` (PowerShell) was denied by the harness (no approval surface); the harness again said every further approval-requiring command would be denied for the session. Nothing was installed, built or run. No source files were changed. The unblock below still applies.

## Session 2026-11-12 #2 (Supervisor Directive 002) — still blocked

| Command | Tool | Result |
|---|---|---|
| `node --version` | Bash | **Ran: v24.16.0** (the only command allowed) |
| `npm --version` | Bash | Denied by harness (no approval surface) |
| `node -e "console.log(process.platform)"` | Bash | Denied by harness |
| `node --version; npm --version; Get-ChildItem …` | PowerShell | Denied by harness |

The harness reported that every further command needing approval would be denied for the rest of that session, so no install, typecheck, test, build, browser run or adoption run happened. No source files were changed. Step 2 file inventory: every file listed in "Completed and incomplete work" exists on disk; there is no `node_modules/`, `package-lock.json` or `dist/`. M0 is **not proven** and must not be submitted for approval.

Exact unblock: before the session starts, allow these commands for `E:\ProjectGraph` (e.g. in `.claude/settings.local.json` `permissions.allow`: `Bash(npm:*)`, `Bash(npx:*)`, `Bash(node:*)`, plus PowerShell equivalents), or run the session interactively so prompts can be approved.

## Why nothing was executed

In the 2026-11-12 session every shell command was auto-denied by the harness's permission system with no way to approve it (even `node --version`). The agent could only read and write files. Consequences:

- No dependency was installed; `package-lock.json` does **not** exist. Versions in `package.json` are candidate pins chosen from memory, not resolved or tested together.
- No typecheck, unit test, build, browser test, or packaging step was run. Expect some compile errors on first `npm run typecheck`.
- `MANIFEST.sha256` and `PACK_VALIDATION.md` describe the original spec pack and are now stale for the edited documents.
- No Git repository exists; nothing was committed.

To avoid repeating this: start the next session with permission to run `node`, `npm`, `npx` in this folder.

## Repository and environment

- Location: `E:\ProjectGraph\projectgraph-v0.1-spec-pack` is treated as the repository root (README, AGENTS.md, package.json live here). The parent `E:\ProjectGraph` also contains a `.lain/` index directory that is unrelated tool data and was not modified.
- Branch/commit: none (not a Git repository).
- OS observed: Windows 11 Pro 10.0.26200 (from the session environment). Node/npm/browser versions: **not determined** (commands blocked).

## Approved objective and guardrails

Owner "SUPERVISOR DECISION — APPROVED" (2026-11-12): Skill + Offline HTML architecture locked; existing-project adoption mandatory through the skill and the user's agent; four-file Markdown contract; read-only discovery; optional discovery fields; proposal review; priority order 1–7. Recorded as ADR-016–ADR-022 in `docs/DECISIONS.md`. Deferred: animation, AI integration, CLI, server, autosave, merge.

## Completed and incomplete work

| Item | Actual change | State | Files |
|---|---|---|---|
| Reconcile START_HERE / START_HERE2 | Conflict table, decisions, scope, data contract, UX, workflow, roadmap, acceptance tests updated | Done (documents) | docs/RECONCILIATION.md, docs/DECISIONS.md, docs/PRODUCT_SPEC.md, docs/DATA_FORMAT.md, docs/UX_SPEC.md, docs/WORKFLOW_VERIFICATION.md, docs/ROADMAP.md, docs/ACCEPTANCE_TESTS.md, AGENTS.md, START_HERE.md |
| Schema 1 edition 1.1 | Optional node fields + `sourceReference` def | Written, not machine-validated | schemas/projectgraph-v1.schema.json |
| Skill | Initialize / Adopt / Continue rewrite; CONTINUATION template | Written | skills/projectgraph/SKILL.md, templates/CONTINUATION.template.md |
| M0 packaging | Vite + vite-plugin-singlefile config, offline CSP injected at build, `verify-dist.mjs` | Written, **not built** | vite.config.ts, projectgraph.html, scripts/verify-dist.mjs |
| M1 portable data | Strict JSON (duplicate keys, proto-safe), envelope parser, validator, serializer | Written, not run | src/domain/json.ts, src/document/envelope.ts, src/domain/validate.ts, src/document/load.ts |
| M2 editor | React Flow adapter, inspector, list/search/filter, add/delete nodes and relations, review/apply diff, import comparison, download + fallback, unload warning | Written, not run | src/ui/*, src/state/*, src/platform/files.ts, src/domain/diff.ts, apply.ts, revision.ts, compare.ts |
| M3 verification/handoff | Status precedence, group coverage, evidence/review forms, handoff, continuation snapshot, decision entry | Written, not run | src/domain/status.ts, src/document/handoff.ts |
| M3a adoption | Discovery fields in UI, proposal review (item-level, conflicts, duplicates, stale base, rejected reviews), first-adoption shell | Written, not run | src/domain/proposal.ts, src/ui/Dialogs.tsx |
| Tests | Unit: document, validate (AT04 matrix), status (AT08–AT10), apply (AT02/05/06/09/11/12/13/20), proposal (AT21), handoff (AT14/15/23). E2E: AT01/02, AT04/13, AT15, AT21 | Written, **never executed** | tests/unit/*, tests/e2e/offline.spec.ts, playwright.config.ts |
| Fixtures | Adoption fixture repo + hand-written example proposal | Written | tests/fixtures/ |
| Release | `package-release.mjs` (zip + SHA-256), QUICKSTART, README status, CHANGELOG | Written, not run | scripts/package-release.mjs, QUICKSTART.md, README.md, CHANGELOG.md |

## Tests and verification

| Test | Command or procedure | Result | Environment | Evidence |
|---|---|---|---|---|
| Typecheck | `npm run typecheck` | Not run | — | None |
| Unit tests | `npm test` | Not run | — | None |
| Build + structural offline check | `npm run build` | Not run | — | None |
| AT01–AT23 | see docs/ACCEPTANCE_TESTS.md | **Not run** | — | None |
| Native Windows+Edge / macOS+Safari / Linux+Firefox | manual smoke | Not run | — | None |

No human reviewed any evidence. No test has passed or failed; all are Not run.

## Attempts, blockers and failures

- Blocker: shell execution denied for every command (see above). Not a code defect.
- Known risks to check first when commands work:
  1. `@xyflow/react` 12.3.5 API details used: `Node.measured`, `ariaLabel` on nodes/edges, `fitView({nodes:[{id}]})`, `onNodeDragStop(e, node, nodes)`, controlled nodes via `applyNodeChanges`. Adjust to the installed version's types.
  2. `vite-plugin-singlefile` option `removeViteModuleLoader` and the inline `<script type="module">` under `file://` with the injected CSP — confirm in Edge/Firefox/Safari.
  3. `tests/unit/document.test.ts` asserts the sample PROJECT.md round-trips byte-identically; if the sample file has CRLF line endings inside the managed block, that test fails by design (managed region is regenerated with LF) — then normalize the sample to LF.
  4. The `?raw` import of `examples/sample-project/.projectgraph/PROJECT.md` (dot-folder path) in `src/ui/App.tsx`.
- `tests/fixtures/adoption-repo/` contains `.projectgraph/proposals/` (the AT21 input). For AT19 copy the repo without that folder (see tests/fixtures/README.md).

## Decisions and pending proposals

ADR-016–ADR-022 recorded (owner-approved). Implementation choices made without new ADRs: hand-written validator instead of a JSON-Schema library (avoids `new Function` code generation under the no-eval rule); explicit "Save to draft" inspector form; viewport/positions rounded (positions to integers, viewport to 0.01); proposal items are per node *field* for precise acceptance; agent-supplied `lastReviewedAt` is never imported from proposals.

## Next sequence

1. `npm install` → commit `package-lock.json`; record Node/npm versions in README and `package.json` engines.
2. `npm run typecheck`, fix errors; `npm test`, fix failures without weakening assertions; `npm run build` and read the verify-dist output.
3. AT01: open `dist/projectgraph.html` from a path with spaces and non-ASCII characters, network disabled; run the e2e suite with `PG_BROWSERS=msedge`. Record versions and the build SHA-256 here. That completes M0.
4. Continue M1–M3a gates, then AT19 with a real agent run on the fixture repo, then M4 native matrix (macOS+Safari and Linux+Firefox need real machines; Playwright WebKit is not Safari).

## Do not lose

- PROJECT.md is the only graph authority; never add browser autosave.
- No writable "verified"; discovery fields never affect status.
- Do not claim any OS/browser result that was not run. Everything in this handoff is Not run.
- License/owner/publication are owner decisions.

## Delivery state

Local artifacts: source and documents only; no `dist/`, no release zip. Remote publication: not performed. Release gates remaining: all (AT01–AT23, native matrix, license). Handoff author/time: implementation agent (Claude Opus 5.5), 2026-11-12.
