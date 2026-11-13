# Handoff — ProjectGraph v0.1 / session 2026-11-13 #7 (Supervisor Directive 004: RC1)

## Resume first

- Project: ProjectGraph 0.1.0-rc.1 (release candidate 1), data schema 1, contract edition 1.1.
- State: **RC1 prepared and committed locally; submitted for final supervisor review. Not published. No Git remote.**
- Source commit (built, tested, packaged): `2d7416cb53f2af675e1c5ed337f121761765f93b` on `main` — `feat: initial offline Markdown-first ProjectGraph v0.1`. A following documentation-only commit adds this handoff, `docs/RC1_VERIFICATION.md`, ADR-026 and the archived previous handoff (see `git log`).
- **Next action:** a person performs M1, M2 and M3 in `docs/MANUAL_TESTS.md` and records the results there; the supervisor reviews `docs/RC1_VERIFICATION.md`.
- Stop condition: do not add a remote, push, tag or publish until the final release review approves it.

## Repository and environment

- Root: `E:\ProjectGraph`, Git branch `main`, clean after the documentation commit. Excluded from Git and still on disk: `projectgraph-v0.1-spec-pack/` (preserved original, do not edit or delete), `.lain/`, `node_modules/`, `dist/`, `release/`, test output.
- Verified environment: Windows 11 Pro 10.0.26200; Node.js 24.16.0; npm 11.13.0; Microsoft Edge 157.0.4341.46 via Playwright 1.65.0 (`PG_BROWSERS=msedge`).
- Artifacts (rebuild with `npm ci && npm run check && npm run release`): `dist/projectgraph.html` SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4`; `release/ProjectGraph-v0.1.0-rc.1.zip` SHA-256 `2734fdf82ff3fc91a9ffa8eb4dc8ebb1515f59c77728bfa17e616cf135f54820`. A fresh clone of the commit reproduced both byte-for-byte.

## Completed work this session

| Item | Change | Files |
|---|---|---|
| Cleanup | Superseded pack documents, stale manifest/validation and the one-off migration script moved unmodified to `docs/archive/pre-release/` with a superseded notice; active docs no longer point at them | `docs/archive/pre-release/`, `CLAUDE.md`, `CONTRIBUTING.md`, `docs/RECONCILIATION.md`, `docs/RELEASE.md` |
| History bytes | Archives, evidence and handoff history exempt from line-ending conversion | `.gitattributes` |
| RC label | Version `0.1.0-rc.1` (zip name only; HTML unchanged) | `package.json`, `package-lock.json`, `README.md`, `CHANGELOG.md` |
| Verification | Typecheck, 78/78 unit, 8/8 Edge browser tests, build + license/offline checks, release, audit 0, contract diff, clone reproduction | `docs/RC1_VERIFICATION.md` (exact command output) |
| Git | `git init -b main`, staged content inspected, first commit with the existing identity | — |
| Records | ADR-026; manual test instructions tightened | `docs/DECISIONS.md`, `docs/MANUAL_TESTS.md` |

No dependency was upgraded and no feature was changed in this session.

## Tests and verification

Exact output: `docs/RC1_VERIFICATION.md`. Per-acceptance-test status: `docs/TEST_REPORT-2026-11-12-session6.md` (unchanged). No human has reviewed the evidence.

## Outstanding (not performed, not simulated)

- M1 physical network-disconnection test — Not run.
- M2 real human review and approval of an adoption proposal — Not run.
- M3 macOS + Safari and Linux + Firefox — Not run; those platforms are unverified.
- Partial acceptance tests as listed in the session 6 report; AT23 decision-append path not exercised.

## Decisions pending (owner)

GitHub account/repository and publication authorization, after the final release review.

## Do not lose

- PROJECT.md is the only graph authority; no autosave; no writable "verified".
- `applyDraft` re-validates the serialized result with the full rules; duplicate warnings need feature identity (ADR-023).
- Documents under `docs/archive/` are superseded; never treat them as current.
- Archive HANDOFF.md before replacing it. `docs/handoffs/2026-11-12-sessions-1-4-HANDOFF.RECONSTRUCTED.md` is a labelled reconstruction, not an original; sessions 5 and 6 are byte-identical originals.

## Delivery state

Local artifacts: RC1 HTML and zip (hashes above), not published. Handoff author/time: implementation agent (Claude Fable 5.2; sessions before #7: Claude Opus 5.5), 2026-11-13T11:35Z.
