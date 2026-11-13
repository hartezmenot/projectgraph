# Implementation roadmap and checklists

The one-day ambition is a focused engineering target, not a guaranteed completion or a reason to drop portability and data integrity. Plan roughly 8–12 focused engineering hours plus any native-platform testing access. If time expires, preserve the working slice, report remaining gates, and hand off. Never label a partial preview v0.1 complete.

## Priority order (owner decision 2026-11-12, ADR-021)

1 Markdown parsing and schema validation (M1) · 2 offline graph rendering (M0/M2) · 3 manual node/relationship editing (M2) · 4 import, diff, approval, export (M2/M3) · 5 skill-based adoption and proposal review (M3a) · 6 continuation and handoff generation (M3/M3a) · 7 cross-platform and acceptance tests (M4/M5). Update HANDOFF.md after each milestone.

## M3a — existing-project adoption (added 2026-11-12)

- [ ] Optional discovery fields in schema, validator, serializer, inspector, and node styling.
- [ ] Proposal parsing, item-level diff, conflict/duplicate/stale-base flags, selective copy into draft.
- [ ] Continuation snapshot export; CONTINUATION template; skill Initialize/Adopt/Continue.
- [ ] Adoption fixture repository and AT19–AT23 evidence.

Exit: AT19–AT23 pass or are recorded with actual results.

## M0 — establish the runnable foundation (roughly 1–2 hours)

- [ ] Inspect repository state and instructions; preserve existing work.
- [ ] Pin compatible toolchain/dependencies; create cross-platform package scripts.
- [ ] Build a two-node editable graph with a file input and Markdown download.
- [ ] Produce one self-contained HTML; prove offline `file://` launch.
- [ ] Check early packaging viability in required browsers; record missing platform access.
- [ ] Record real commands/results and implementation decisions in HANDOFF.md.

Exit: AT01 and a minimal AT02 slice pass on an available native environment. If packaging cannot meet the contract, isolate that blocker immediately. Do not spend the day on visual polish while the delivery path is unresolved.

## M1 — reliable portable memory (roughly 1–2 hours)

- [ ] Implement exact envelope parser, duplicate-key protection and schema checks.
- [ ] Implement semantic graph validation, source/path rules and revision history checks.
- [ ] Implement deterministic serialization and preserved narrative.
- [ ] Create baseline/draft state and safe error retention.
- [ ] Cover valid/invalid files, Unicode/CRLF/BOM, round trips and unsupported versions.

Exit: AT02–AT04 pass. A malformed import cannot destroy live work.

## M2 — functional editor (roughly 2–3 hours)

- [ ] Node/criterion/source field CRUD and group rules.
- [ ] Relations, cycle checks, deletion impact and contentVersion normalization.
- [ ] Graph movement, pan/zoom/fit, persistent viewport.
- [ ] Inspector, list, search/filter, counts and basic keyboard route.
- [ ] Review/apply diff, history, explicit replacement and download controls.

Exit: AT05–AT07, AT12–AT13 pass. Editing is fully functional and survives export/reopen.

## M3 — truthful verification and handoff (roughly 1–2 hours)

- [ ] Evidence entry and immutable records.
- [ ] Human review with exact criteria coverage and source/version binding.
- [ ] Status precedence, stale review, latest failures, dependencies and group totals.
- [ ] Handoff export with truthful defaults and continuation fields.
- [ ] Demonstrate Settings includes missing Logout/Change directory instead of hiding them.

Exit: AT08–AT11 and AT14 pass. No self-declared completion can create a verified node.

## M4 — portability and release hardening (roughly 1–2 hours plus access time)

- [ ] Run packaged app offline and untrusted-content cases.
- [ ] Execute native OS/browser matrix and clean source builds.
- [ ] Check size/performance bound and export failure behavior.
- [ ] Fix defects, rerun affected tests, retain evidence.

Exit: AT15–AT16 and AT18 pass; report unavailable native tests honestly.

## M5 — clean first publication (roughly 0.5–1 hour)

- [ ] Update README to actual shipped features and verified setup steps.
- [ ] Complete changelog, license decision, third-party notices and limitations.
- [ ] Prepare HTML, example memory, quick start, zip and checksums.
- [ ] Run AT17 and complete the release checklist.
- [ ] Update final handoff with actual revision, test evidence and release status.
- [ ] Let the owner review and authorize remote publishing if not already authorized.

Exit: ready-to-publish local release candidate. A local candidate is not a GitHub release until actually published.

## Checkpoint report

After each milestone, record: observable behavior delivered; acceptance IDs and results; files/commit; unresolved risk; exact next action. Do not pause for supervisor approval after every routine milestone. The owner can request a review; the implementation agent can continue accepted work otherwise.

## Safe cuts if the target day is tight

Cut decoration, extra sample projects, optional screenshots, alternate themes, custom icons, minimap, drag-connect polish when the connection form works, and convenience shortcuts. Do not cut actual graph editing, Markdown round-trip, schema validation, change review, stale verification, accessibility route, or honest platform reporting. Changes to release gates require an explicit owner decision; an interim preview is allowed if accurately labeled.

## Gradual upgrades after v0.1

Candidates, not commitments: v0.2 file convenience and richer read-only summaries; later optional test-runner/evidence automation; then optional harness adapters and planning chat; eventually activity animation based on real events. Each proposal needs a use case, compatibility plan, privacy/auth design if relevant, acceptance criteria, and human approval. Animation must never imply execution that did not happen. Keep schema migrations deliberate and existing Markdown readable.
