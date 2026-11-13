# Handoff — ProjectGraph v0.1 / session 2026-11-12 #6 (Supervisor Directive 003: M1 + release stabilization)

## Resume first

- Project: ProjectGraph v0.1.0 (product), data schema 1, contract edition 1.1. **M0 approved for Windows + Microsoft Edge only.**
- Repository root: `E:\ProjectGraph` (this folder). `projectgraph-v0.1-spec-pack/` is the retained original, excluded from Git; do not edit or delete it.
- Current task: release stabilization. All automated checks pass (78 unit, 8 Edge browser journeys, build, license and offline checks, `npm audit` 0).
- **Next action:** a person runs `docs/MANUAL_TESTS.md` M1 (physical network disconnection) and M2 (human review of the agent's adoption proposal) and records the results there. In parallel the owner decides the items under "Decisions pending".
- Stop/decision condition: no GitHub publication until the final release review (supervisor policy). Owner decisions pending (below).

## Repository and environment

- Git: none at the root yet. Fresh-checkout behaviour was tested with throwaway repositories (see the report). `.gitignore` excludes the spec pack, `.lain/`, build output and test output; `.gitattributes` pins LF.
- Verified environment: Windows 11 Pro 10.0.26200; AMD Ryzen 7 5700G / 47.9 GB; Node.js 24.16.0; npm 11.13.0; Edge 157.0.4341.46; Playwright 1.65.0 (`PG_BROWSERS=msedge`; Playwright's own Chromium/Firefox/WebKit are not installed on this machine).
- Toolchain (exact pins): Vite 6.4.6, Vitest 4.1.12, vite-plugin-singlefile 2.3.4, @vitejs/plugin-react 4.7.0, TypeScript 5.6.3, @playwright/test 1.65.0. Development needs Node 20/22/≥24.
- Final artifacts: `dist/projectgraph.html` SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4`; release zip SHA-256 `fafa33c497b94e996e3b577e4c37842ba3e5a756c589f00815bc0ea0ac17444f`. Both reproduced byte-identically from a default Windows clone.

## Completed work this session

| Item | Change | State | Files |
|---|---|---|---|
| Migration verification | Found the copy already applied (106/106 identical); `npm ci`, check, e2e at root | Done | `.gitignore`, `projectgraph-v0.1-spec-pack/MIGRATED_TO_ROOT.md` |
| Duplicate detection (ADR-023) | Feature-identity rules; shared files = possible relationship; EOL-only narrative ignored | Done, 5 new unit tests, replayed real AT19 proposal | `src/domain/proposal.ts`, `tests/unit/proposal.test.ts`, `docs/DATA_FORMAT.md`, `docs/UX_SPEC.md` |
| AT07 | New keyboard/accessibility journey at 1024×768 | Pass | `tests/e2e/navigation.spec.ts` |
| AT18 | 200/400 performance + over-limit refusal; apply byte-limit unit test | Pass | `tests/e2e/limits.spec.ts`, `tests/unit/apply.test.ts` |
| AT22 | Separate Sonnet agent continued the fixture repo; independently verified | Pass (same vendor caveat) | `docs/evidence/AT22-2026-11-12/` |
| AT17 | Fresh-clone reproduction; `.gitattributes` fix | Partial (open items below) | `.gitattributes` |
| Licensing (ADR-024) | MIT LICENSE, generated notices (17 packages), embedded in HTML, build guard | Done | `LICENSE`, `THIRD_PARTY_NOTICES.md`, `scripts/third-party-notices.mjs`, `vite.config.ts`, `scripts/verify-dist.mjs`, `package.json` |
| Dev-tool upgrade | 7 audit findings → 0; tried in a throwaway clone first | Done | `package.json`, `package-lock.json` |
| Records | ADR-023–025; report; manual test procedures; README/CHANGELOG/SKILL fixes; history labels | Done | `docs/DECISIONS.md`, `docs/TEST_REPORT-2026-11-12-session6.md`, `docs/MANUAL_TESTS.md`, `README.md`, `CHANGELOG.md`, `skills/projectgraph/SKILL.md`, `docs/handoffs/` |

## Tests and verification

See `docs/TEST_REPORT-2026-11-12-session6.md`. Pass: M0 gate, AT02, AT07, AT15, AT18, AT22; AT19 pass with deviation; others Partial; physical disconnection, human review, macOS+Safari, Linux+Firefox **Not run**. No human has reviewed evidence.

## Remaining failures and known limitations

- No failing automated test.
- Physical network disconnection not feasible for the agent (it would cut its own session; no admin rights). Procedure: MANUAL_TESTS M1.
- Human review of an adoption proposal outstanding: MANUAL_TESTS M2.
- Native matrix: macOS+Safari and Linux+Firefox untested (MANUAL_TESTS M3).
- AT23 decision-append path not exercised.
- Observations kept for UX review: a group whose children are all proposed shows "Needs review"; PROJECT.md narrative is never rewritten by the editor, so adoption narratives go stale unless a human edits them.

## Decisions pending (owner)

1. Confirm the copyright holder in LICENSE (provisional: "2026 ProjectGraph contributors").
2. Historical spec-pack files at the root (`MANIFEST.sha256` and `PACK_VALIDATION.md` are stale; `START_HERE.md`, `START_HERE2.md`, `MASTER_IMPLEMENTATION_PROMPT.md`, `PROJECTGRAPH_BLUEPRINT.md`): keep in the public repository, move under `docs/history/`, or leave only in the excluded spec pack. `AGENTS.md`/`CLAUDE.md` reference some of them.
3. When to `git init` + first commit at the root, and the GitHub account/repository (no publication before the final release review).

## Do not lose

- PROJECT.md is the only graph authority; no autosave; no writable "verified".
- `applyDraft` always re-validates the serialized result with the full (non-draft) rules.
- Duplicate warnings require feature identity; never revert to "any shared path".
- Do not claim results for platforms or manual tests that were not run. HANDOFF history: archive before replacing; the sessions #1–#4 file is a labelled reconstruction.

## Delivery state

Local artifacts: `dist/projectgraph.html`, `release/ProjectGraph-v0.1.0.zip` (preview; not published). Remote publication: not performed. Handoff author/time: implementation agent (Claude Opus 5.5), 2026-11-12T18:40Z. Previous handoffs: `docs/handoffs/2026-11-12-session-5-HANDOFF.md` (original, byte-identical) and `docs/handoffs/2026-11-12-sessions-1-4-HANDOFF.RECONSTRUCTED.md` (reconstruction).
