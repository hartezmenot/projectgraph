# v0.1.0 release scope and publishing checklist

Status (2026-12-01): release candidate RC1 is locally verified and approved at the engineering level; see [RC1_VERIFICATION.md](RC1_VERIFICATION.md) and [VERIFICATION-2026-11-30-linux.md](VERIFICATION-2026-11-30-linux.md). **Not published.** The owner has accepted the RC for now and chosen to keep it unpublished. M1 remains **Not run**, M2 is **Partial** (started, not completed), macOS + Safari remains **Not run**, and AT14/AT23 remain **Partial** (see [MANUAL_TESTS.md](MANUAL_TESTS.md) and the Linux report). Publication is not authorized; follow [PUBLICATION_CHECKLIST.md](PUBLICATION_CHECKLIST.md) if that decision is reopened.

## Release contract

Ship a functioning manual graph editor, portable memory format and documentation. Every required behavior in PRODUCT_SPEC.md and every AT01–AT23 release gate must be addressed. No AI connection, subscription login, background verification, animation, native installer or cloud feature belongs in v0.1.

## Current readiness (2026-12-01)

| Item | State |
|---|---|
| Product code | `2d7416cb53f2af675e1c5ed337f121761765f93b`, unchanged |
| `dist/projectgraph.html` | 500,253 bytes; SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4` |
| `release/ProjectGraph-v0.1.0-rc.1.zip` | 563,343 bytes; 15 files; SHA-256 `e2b32a65a6abb939b4a21284b54582b6668d5e797cc8096f56d6e5c81c2059c8` |
| Automated checks | Pass: Windows 11 + Edge 157 historical; Arch Linux + native Firefox 161 and Playwright Firefox/Chromium |
| Clean-clone build | Pass at verification commit `9ab3a4742ef8a3949f88172c2233a2c338b3b6bf` |
| M1 physical offline | **Not run** |
| M2 human adoption review | **Partial** — owner opened, read some, applied some items; not completed |
| M3 macOS + Safari | **Not run** |
| AT14 / AT23 | **Partial** |
| Owner decision | 2026-12-01: accepted the RC for now; keep unpublished |
| Skill in bundle | **Yes** — `skill/projectgraph/` with `SKILL.md` and three templates |
| Skill installation guide | [INSTALLING-THE-SKILL.md](INSTALLING-THE-SKILL.md) |
| Publication | Not authorized |
| Tag / remote / release | None |

## Local release bundle

```text
ProjectGraph-v0.1.0-rc.1/
  projectgraph.html
  QUICKSTART.md
  README.md
  CHANGELOG.md
  LICENSE                   # MIT
  THIRD_PARTY_NOTICES.md     # actual bundled dependency notices
  example-project/
    .projectgraph/
      PROJECT.md
      CONTINUATION.md
      HANDOFF.md
      DECISIONS.md
  skill/
    projectgraph/
      SKILL.md
      CONTINUATION.template.md
      HANDOFF.template.md
      DECISION.template.md
  SHA256SUMS.txt
```

The source repository also retains tests, schema, instructions, lockfile and specification. Do not include node_modules, temporary logs with personal data, credentials, generated intermediate bundles, or machine-specific paths in the release zip. Keep fixture evidence clearly synthetic.

## Technical readiness

- [ ] All required features implemented; deferred list unchanged unless owner approved a change.
- [ ] AT01–AT23 recorded individually with actual evidence and known limitations.
- [ ] Native matrix Windows/Edge, macOS/Safari, Linux/Firefox completed; exact versions recorded.
- [ ] Clean checkout builds reproducibly using documented Node/npm and lockfile.
- [ ] Packaged HTML works offline from a path with spaces/Unicode; no external runtime requests.
- [ ] Downloaded Markdown round-trips in a fresh session, including all graph details and narrative.
- [ ] No false green: missing, stale, failed, rejected or dependency-blocked evidence stays visible.
- [ ] Invalid imports and cancelled actions preserve prior work.
- [ ] Keyboard/list workflow and size/performance target checked.
- [ ] Release zip inspected and checksums independently verified after extraction.

## Documentation and ownership

- [ ] README accurately says implemented or preview and gives tested download/setup steps.
- [ ] README explains manual downloads/replacement, no disk autosave and manual sourceRef updates.
- [ ] Meaning of Verified — human reviewed and absence of automatic test execution are explicit.
- [ ] Screenshots, if used, are from the actual app and sample data is labeled.
- [ ] Changelog contains actual changes; no invented migration or support promises.
- [ ] Skill and templates are present in the bundle; installation instructions are accessible in [INSTALLING-THE-SKILL.md](INSTALLING-THE-SKILL.md) and the release notes.
- [ ] M1/M3 **Not run**, M2 **Partial**, AT14/AT23 **Partial**, and macOS/Safari **Not run** are stated in the release notes and handoff.
- [ ] The frozen ZIP's README skill-path mismatch is accepted and disclosed, or fixed with owner-approved re-verification.
- [ ] Owner has selected a license and copyright attribution; actual LICENSE and dependency notices included.
- [ ] Owner has supplied the intended GitHub repository/account and remote publication authorization.
- [ ] HANDOFF.md describes actual branch/commit/dirty state, evidence and remaining work.

License: MIT, `Copyright (c) 2026 ProjectGraph contributors` (Supervisor Directives 003/004, ADR-024). The checklist above is a template; its actual state for RC1 is recorded in RC1_VERIFICATION.md. The GitHub repository/account and publication authorization are still owner decisions.

## GitHub publication sequence

The detailed, gated version is [PUBLICATION_CHECKLIST.md](PUBLICATION_CHECKLIST.md). The owner has accepted the RC for now and has not authorized publication. Do not create a remote, tag, push or release until M1/M2 evidence is completed or explicitly waived and publication is explicitly authorized.

1. Finish and inspect the local candidate, diff, test report, zip and release notes.
2. Confirm only missing ownership/license/publication decisions with the owner; do not ask again if already authorized.
3. Commit reviewed source and docs using the repository's normal workflow. If no Git repository exists, initialize only the intended project folder and inspect staged contents.
4. Create the reviewed tag (`v0.1.0-rc.1` proposed) only for the final reviewed commit after the manual results are recorded; do not overwrite an existing tag.
5. Push to the authorized repository, then publish release notes describing actual behavior, attach the verified zip and checksum, and point README to the actual release URL.
6. Verify the published asset can be downloaded and matches the local checksum. Record URL/tag/source commit in the handoff.

Repository hosting is a publication destination, not a runtime dependency. A GitHub Pages demo is optional later and must not delay the portable artifact.

## If release gates remain

Keep the full v0.1 checklist open. An explicitly labeled preview may be shared if the owner wants it, with unsupported/untested combinations and missing behavior named clearly. Do not call it the completed universal v0.1 release. Preserve the local candidate and exact next action.

## Suggested release notes shape

Use [RELEASE_NOTES-v0.1.0-rc.1.md](RELEASE_NOTES-v0.1.0-rc.1.md) as the draft: what works; download/open steps; tested environments; how to retain PROJECT.md/HANDOFF.md; what Verified means; known limitations; deferred integrations/animation; source commit and checksum; upgrade/migration notes; and the exact manual-gate status. Populate from facts, not this template's desired outcomes.
