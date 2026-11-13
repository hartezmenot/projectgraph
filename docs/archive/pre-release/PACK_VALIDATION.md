# Specification pack validation

Validated: 2026-11-12. This report concerns the specification deliverable only. No ProjectGraph application is implemented or tested by these checks. AT01–AT18 remain Not run.

## Performed checks

- Pass: JSON Schema meta-validation.
- Pass: Sample envelope and schema validation.
- Pass: Sample semantic IDs/relations/history/path validation.
- Pass: 13 negative contract fixtures rejected by independent pack checker.
- Pass: Synthetic evidence/review shape and reference validation.
- Pass: 110 local Markdown links resolved.
- Pass: All Markdown decoded as UTF-8 without replacement characters.
- Pass: 14 requirement IDs and 18 acceptance-case definitions present.

- Pass: portable skill validated with the bundled skill validator (`Skill is valid!`).
- Reviewed: data authority, manual persistence, evidence freshness, approval scope, deferred integrations, README status and initial handoff agree on the manual-first release boundary.

The negative-fixture checker is an independent documentation/schema sanity check used while preparing this pack; it is not the future app's parser or test suite. The schema intentionally requires additional semantic validation specified in docs/DATA_FORMAT.md. No native OS/browser compatibility or performance result is claimed.

## Archive verification

The release preparation step checks each packaged file's SHA-256 against MANIFEST.sha256 and verifies zip integrity and entry count. The zip contains one top-level projectgraph-v0.1-spec-pack directory, including hidden .github and sample .projectgraph folders. An external SHA-256 file accompanies the zip. The manifest excludes itself.

## Remaining implementation work

Build the application, implement all invariants, run the complete acceptance suite, record the native matrix, make the owner license/publication decisions, and prepare the actual product release. See HANDOFF.md and docs/ROADMAP.md.
