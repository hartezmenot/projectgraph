# v0.1.0 release scope and publishing checklist

Status (2026-11-12): release candidate RC1 prepared locally; see [RC1_VERIFICATION.md](RC1_VERIFICATION.md) for what is and is not verified. Not published. Publish only after the final supervisor review and the outstanding manual checks in [MANUAL_TESTS.md](MANUAL_TESTS.md) are decided.

## Release contract

Ship a functioning manual graph editor, portable memory format and documentation. Every required behavior in PRODUCT_SPEC.md and every AT01–AT18 release gate must be addressed. No AI connection, subscription login, background verification, animation, native installer or cloud feature belongs in v0.1.

## Local release bundle

```text
ProjectGraph-v0.1.0/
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
- [ ] AT01–AT18 recorded individually with actual evidence and known limitations.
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
- [ ] Owner has selected a license and copyright attribution; actual LICENSE and dependency notices included.
- [ ] Owner has supplied the intended GitHub repository/account and remote publication authorization.
- [ ] HANDOFF.md describes actual branch/commit/dirty state, evidence and remaining work.

License: MIT, `Copyright (c) 2026 ProjectGraph contributors` (Supervisor Directives 003/004, ADR-024). The checklist above is a template; its actual state for RC1 is recorded in RC1_VERIFICATION.md. The GitHub repository/account and publication authorization are still owner decisions.

## GitHub publication sequence

1. Finish and inspect the local candidate, diff, test report, zip and release notes.
2. Confirm only missing ownership/license/publication decisions with the owner; do not ask again if already authorized.
3. Commit reviewed source and docs using the repository's normal workflow. If no Git repository exists, initialize only the intended project folder and inspect staged contents.
4. Push to the authorized repository. Create tag `v0.1.0` only for the reviewed source commit; do not overwrite an existing tag.
5. Publish release notes describing actual behavior, attach the verified zip and checksum, and point README to the actual release URL.
6. Verify the published asset can be downloaded and matches the local checksum. Record URL/tag/source commit in the handoff.

Repository hosting is a publication destination, not a runtime dependency. A GitHub Pages demo is optional later and must not delay the portable artifact.

## If release gates remain

Keep the full v0.1 checklist open. An explicitly labeled preview may be shared if the owner wants it, with unsupported/untested combinations and missing behavior named clearly. Do not call it the completed universal v0.1 release. Preserve the local candidate and exact next action.

## Suggested release notes shape

What works; download/open steps; tested environments; how to retain PROJECT.md/HANDOFF.md; what Verified means; known limitations; deferred integrations/animation; source commit and checksum; upgrade/migration notes. Populate from facts, not this template's desired outcomes.
