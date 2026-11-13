# Handoff — ProjectGraph v0.1 / session 2026-11-12 #5 (Supervisor Directive 002: verification)

## Resume first

- Project: ProjectGraph v0.1.0 (product), data schema 1, contract edition 1.1.
- Current task: **M0 exit evidence complete on Windows+Edge; submitted for supervisor review.** Remaining release gates listed below.
- **Next action:** supervisor/owner reviews `docs/TEST_REPORT-2026-11-12.md`. After M0 approval: (1) owner chooses a license and approves the root migration; (2) run `node scripts/migrate-to-root.mjs --apply`, then at `E:\ProjectGraph` run `npm ci`, `npm run check`, `$env:PG_BROWSERS='msedge'; npm run test:e2e`; (3) `git init` at the root and commit; (4) add THIRD_PARTY_NOTICES.md; (5) continue with the Partial/Not-run ATs (AT07, AT18 first).
- Stop/decision condition: owner decisions pending for license, root migration (`--apply`), GitHub repository/account and publication (ADR-015), and the duplicate-detection rule (see Decisions).

## Repository and environment

- Location: `E:\ProjectGraph\projectgraph-v0.1-spec-pack` is still the working root. `E:\ProjectGraph` also contains `.lain/` (unrelated tool index data, untouched).
- Branch/commit: none (not a Git repository).
- Environment (verified this session): Windows 11 Pro 10.0.26200; Node.js v24.16.0; npm 11.13.0; Microsoft Edge 157.0.4341.46; Playwright 1.65.0. Installed packages match package.json (`npm ls --depth=0`): @xyflow/react 12.3.5, react/react-dom 18.3.1, typescript 5.6.3, vite 5.4.21, vite-plugin-singlefile 2.0.3, vitest 2.1.9.
- `node_modules/` and `package-lock.json` already existed when this session started (created 23:51 local, before its first command); package.json carried `^` ranges for vite/vitest/playwright at that point.
- Shell execution worked in this session. The earlier blocker (all commands auto-denied) no longer applies.

## Completed work this session

| Item | Actual change | State | Files |
|---|---|---|---|
| Typecheck | `npm run typecheck` | Clean on first run, still clean after fixes | — |
| Unit tests | 69/70 at first run → fixed defect 1 → 72/72 (2 tests added) | Pass | tests/unit/apply.test.ts, tests/unit/proposal.test.ts |
| Defect 1: criterion removal blocked when evidence exists | Draft-mode semantic validation; full check still at apply | Fixed, retested | src/domain/validate.ts, src/state/edits.ts, src/domain/proposal.ts |
| Defect 2: new nodes stacked on top of each other | `freePosition()` for Add node | Fixed, retested | src/state/edits.ts, src/ui/App.tsx |
| Defect 3: proposal default selection could be unappliable | Self-consistent defaults (requirements must be preselected) | Fixed, retested (test fails without fix) | src/domain/proposal.ts |
| Build | `npm run build` → single `dist/projectgraph.html`, 477,291 bytes, SHA-256 `fb68a036…2622`, verify-dist passed | Pass | — |
| E2E (Edge) | AT01/AT02 extended with rendered 2 nodes + 1 edge and canvas select/drag; new AT13 reimport-safety test; `PG_APP_PATH` override | 5/5 pass from dist/ and from a spaces + non-ASCII folder; also a headed run | tests/e2e/offline.spec.ts |
| AT19 real adoption run | Initialize/Adopt → scripted review in Edge → Continue → re-adopt, on a Git copy of the fixture | Pass with deviation (see report) | docs/evidence/AT19-2026-11-12/ |
| Release packaging | `npm run release` | Works; LICENSE and THIRD_PARTY_NOTICES missing (warnings) | — |
| Root migration prep | `scripts/migrate-to-root.mjs` (copy-only, dry-run default, abort on any collision, SHA-256 verify). Dry run against `E:\ProjectGraph`: 103 files, no collisions, `.lain` untouched. Self-tests in %TEMP%: collision abort and apply+verify both worked | Prepared, **not applied** | scripts/migrate-to-root.mjs |
| Records | Acceptance report, AT19 evidence, this handoff, README/CHANGELOG status | Done | docs/TEST_REPORT-2026-11-12.md, README.md, CHANGELOG.md, docs/ACCEPTANCE_TESTS.md, tests/fixtures/README.md |

## Commands executed (all real)

`node --version`, `npm --version`, `npm ls --depth=0`, `npm run typecheck`, `npm test` / `npx vitest run`, `npm run build`, `npm run check`, `npm run release`, `PG_BROWSERS=msedge npx playwright test` (several runs; headless and `--headed`; with and without `PG_APP_PATH`), `PG_BROWSERS=msedge,chromium …` (chromium failed: browser build not installed), `node scripts/migrate-to-root.mjs` (dry run + %TEMP% self-tests), and the AT19 scripts under `docs/evidence/AT19-2026-11-12/scripts/` plus `git init/commit/status/diff` and `sha256sum` in the scratch fixture copy.

## Tests and verification

See `docs/TEST_REPORT-2026-11-12.md` for every row. Summary: M0 gate Pass (Windows+Edge); AT02, AT15 Pass (Windows+Edge); AT19 Pass with deviation; AT03–AT06, AT08–AT14, AT16, AT20, AT21, AT23 Partial; AT07, AT17, AT18, AT22 Not run. macOS+Safari and Linux+Firefox Not run (no machines). No human has reviewed the evidence.

## Remaining failures and known limitations

- No failing tests at handoff time.
- Offline = Playwright emulated offline + CSP `connect-src 'none'`; the network adapter was not physically disabled.
- AT19 human review was simulated by a Playwright script; AT22 (different agent) not run.
- Playwright Chromium/Firefox/WebKit engines not installed (`npx playwright install` would download them).
- Release blockers: LICENSE (owner), THIRD_PARTY_NOTICES.md for bundled React/React Flow (MIT), no Git repo, stale `MANIFEST.sha256`/`PACK_VALIDATION.md` (describe the original spec pack).

## Decisions and pending proposals

ADR-016–ADR-022 unchanged. No new ADR written. For owner decision:
1. Duplicate detection currently flags any shared `sourcePaths`/`sourceReferences` path (spec-literal per DATA_FORMAT §Stable identity); in small repos nearly every new node is flagged. Option: title match or identical source-path set only.
2. Root migration: run `--apply` (copy) and later delete the old folder by hand.
3. License and publication (ADR-015).

## Do not lose

- PROJECT.md is the only graph authority; never add browser autosave.
- No writable "verified"; discovery fields never affect status.
- `applyDraft` must keep running the full (non-draft) semantic validation on the serialized result; draft mode only relaxes the pre-apply criterion-binding check.
- Do not claim any OS/browser result that was not run.

## Delivery state

Local artifacts: `dist/projectgraph.html` (SHA-256 fb68a0364cee4d2af693c73768ac50f6c2c07f03d6a295a13a947e93edfd2622), `release/ProjectGraph-v0.1.0.zip` (SHA-256 5bba24c413e23085545ffc90acb31cc2faa2d258944e2c950499d4164d1d8070; preview only, no license). Remote publication: not performed. Handoff author/time: implementation agent (Claude Opus 5.5), 2026-11-12T16:15Z.

## Earlier sessions (summary)

Sessions #1 (reconciliation + source writing) and #2–#4 (2026-11-12) could not execute any command: the harness auto-denied every shell call. All source was written without compilation in session #1. The previous HANDOFF.md was overwritten before it was archived; a **reconstruction** (clearly labelled, not an original) is at `docs/handoffs/2026-11-12-sessions-1-4-HANDOFF.RECONSTRUCTED.md`.
