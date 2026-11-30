# Changelog

## 0.1.0-rc.1 — release candidate 1 (not published)

Status: release candidate verified by automated checks on Windows 11 + Edge 157 (historical) and Arch Linux + native Firefox 161 (2026-11-30); macOS + Safari untested; physical network-disconnection test and human adoption review outstanding (docs/MANUAL_TESTS.md).

- Linux takeover verification (2026-11-30): typecheck, 78/78 unit tests, 8/8 Playwright Firefox and Chromium journeys, native Firefox 161 `file://` create/drag/apply/download/reimport and proposal/handoff journeys, build/offline/license checks, and `npm audit` 0; `projectgraph.html` reproduced byte-identically (`12e31271…`). No product code changed. See docs/VERIFICATION-2026-11-30-linux.md.
- Repository cleanup (Supervisor Directive 004): superseded specification-pack documents, the stale manifest/validation files and the one-off migration script moved to `docs/archive/pre-release/` with a superseded notice; historical records stored without line-ending conversion.

- Licensing: MIT `LICENSE` (provisional holder "2026 ProjectGraph contributors"); generated `THIRD_PARTY_NOTICES.md` (17 bundled packages); license + notices embedded in `projectgraph.html`; the build fails if a bundled package lacks a notice (ADR-024).
- Duplicate detection in proposal review uses feature identity (title, criteria) instead of any shared file; shared files are shown as a possible relationship (ADR-023). Line-ending-only narrative differences are no longer offered as replacements.
- Repository root moved to `E:\ProjectGraph` (copy-only, verified); `.gitattributes` pins LF so fresh clones build byte-identical output (ADR-025).
- Dev tooling: Vite 6.4.6, Vitest 4.1.12, vite-plugin-singlefile 2.3.4, @vitejs/plugin-react 4.7.0, Playwright 1.65.0 (exact pins); `npm audit` reports 0 vulnerabilities. Node.js 20/22/≥24 required for development.
- New browser journeys: AT07 (keyboard navigation, filters, accessibility at 1024×768) and AT18 (200 nodes / 400 edges performance, over-limit refusal).

- Fixed (2026-11-12 verification session): removing a criterion from a node with evidence was rejected before apply; newly added nodes were placed on top of each other; proposal default selection could include relations whose node was not selected.
- Tests: AT01/AT02 browser journey now asserts the rendered nodes/edge and canvas drag; new AT13 reimport-safety journey; `PG_APP_PATH` runs the suite against a copied HTML file.
- One-off copy-only migration script used to move the application to the repository root (now archived in `docs/archive/pre-release/`).

- Owner decision 2026-11-12 (ADR-016–ADR-022): Skill + offline HTML architecture locked; existing-project adoption made mandatory for v0.1.
- Data contract edition 1.1: optional node discovery fields (`implementation`, `discovery`, `confidence`, `inferenceEvidence`, `sourceReferences`, `lastReviewedAt`); CONTINUATION.md, `proposals/`, `handoffs/` companion rules. Edition-1.0 files remain valid.
- ProjectGraph skill rewritten with Initialize / Adopt / Continue workflows; CONTINUATION template added.
- Application source: strict envelope parser and duplicate-key JSON parser; schema and semantic validator; deterministic serializer; status derivation; diff, apply and revision rules; reimport comparison; item-level proposal review; handoff, continuation and decision renderers; React + React Flow editor with inspector, list view, filters, dialogs.
- Build: Vite single-file build with offline Content-Security-Policy, `scripts/verify-dist.mjs`, `scripts/package-release.mjs`.
- Tests written: unit tests for parser, validation matrix, status rules, apply/revision, proposals, handoff escaping; Playwright journeys for AT01/AT02/AT04/AT13/AT15/AT21.
- Acceptance tests AT19–AT23 added for adoption and continuation.

## Specification pack 1.0 — 2026-11-12

- Defined the manual-first v0.1 scope and separated future AI integrations and animation.
- Added implementation prompt, architecture, data schema, status rules, UI behavior and acceptance cases.
- Added roadmap, agent instructions, portable skill, decision records and handoff templates.
- Added a valid planning example and release/GitHub preparation guidance.
- Recorded the recovered conversation context and unavailable original blueprint attachment.
