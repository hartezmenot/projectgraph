# ProjectGraph 0.1.0-rc.1 — release-candidate verification report

Prepared 2026-11-13 (UTC) under Supervisor Directive 004. **Not published; no Git remote exists.** Submitted for final supervisor review.

Everything below was produced by commands actually run for this report; command output is reproduced unedited (colour codes disabled with `NO_COLOR=1`). Nothing here covers macOS, Linux, Safari or Firefox.

## Summary

| Item | Value |
|---|---|
| Source commit (verified, built and tested) | `2d7416cb53f2af675e1c5ed337f121761765f93b` on `main`, message `feat: initial offline Markdown-first ProjectGraph v0.1` |
| `projectgraph.html` | 500,253 bytes, SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4` |
| `ProjectGraph-v0.1.0-rc.1.zip` | 562,408 bytes, 15 files, SHA-256 `2734fdf82ff3fc91a9ffa8eb4dc8ebb1515f59c77728bfa17e616cf135f54820` |
| Typecheck | clean (exit 0) |
| Unit tests | 78 passed / 78 (6 files) |
| Browser tests (built HTML via `file://`, offline, Microsoft Edge) | 8 passed / 8 (3 files) |
| `npm audit` | 0 vulnerabilities |
| Deterministic build | yes: a fresh clone of the commit rebuilt byte-identical HTML and zip |
| Tested platform | Windows 11 Pro 10.0.26200, Microsoft Edge 157.0.4341.46 (Playwright 1.65.0, `channel: msedge`), Node.js 24.16.0, npm 11.13.0 |
| License | MIT, `Copyright (c) 2026 ProjectGraph contributors` |

A later documentation-only commit adds this report and the updated HANDOFF.md; it does not change any file that is built, tested or packaged.

## Outstanding manual checks (NOT performed)

Procedures: [MANUAL_TESTS.md](MANUAL_TESTS.md). None of these was simulated.

| Check | Status | Why it is open |
|---|---|---|
| M1 — physical network-disconnection test (Windows + Edge) | **Not run** | Needs a person to switch the network off; the agent cannot do it without ending its own session |
| M2 — real human review and approval of an adoption proposal | **Not run** | The approval decision must be a human's. The 2026-11-12 review was a script and is labelled as such |
| M3 — native macOS + Safari and Linux + Firefox | **Not run / unverified** | No such machines were available |

## Remaining limitations

- Verified on one platform only (above). "Offline" in the automated tests means Playwright's emulated offline mode plus the built-in `connect-src 'none'` policy, not a physically disconnected machine.
- Most acceptance tests beyond M0, AT02, AT07, AT15, AT18, AT22 are partially covered (unit level or one browser); see [TEST_REPORT-2026-11-12-session6.md](TEST_REPORT-2026-11-12-session6.md). AT19 passed with a recorded deviation; AT23's decision-append path is not exercised.
- AT22 used a different model from the same vendor, not a different product.
- No human has reviewed any of the recorded evidence.
- Playwright's bundled Chromium, Firefox and WebKit are not installed on the test machine; only real Edge was used.
- Product limits by design: 200 nodes, 400 relations, 2 MiB per file; no autosave, merge, AI integration, CLI or server.
- `verify-dist` prints a warning listing URL strings found in the file. They are repository URLs inside the embedded third-party license text and React Flow's attribution strings; none is requested at runtime (the browser tests fail on any non-`file:`/`data:`/`blob:` request).

## Repository cleanup performed

- Moved to `docs/archive/pre-release/` (unmodified, SHA-256 listed in its README, each verified identical to the preserved original pack): `START_HERE.md`, `START_HERE2.md`, `MASTER_IMPLEMENTATION_PROMPT.md`, `PROJECTGRAPH_BLUEPRINT.md`, `MANIFEST.sha256`, `PACK_VALIDATION.md`; plus the obsolete one-off `migrate-to-root.mjs`. The archive README states they are superseded and names the current sources of truth.
- Active entry points: `README.md` and `QUICKSTART.md`. `CLAUDE.md` and `CONTRIBUTING.md` no longer point at archived files; `docs/RECONCILIATION.md` carries a provenance banner; `docs/RELEASE.md` no longer says the license is undecided.
- `.gitattributes`: LF for source; `docs/archive/**`, `docs/evidence/**`, `docs/handoffs/**` stored byte-for-byte.
- The reconstructed handoff remains labelled in its filename and banner (`docs/handoffs/2026-11-12-sessions-1-4-HANDOFF.RECONSTRUCTED.md`).
- The original `projectgraph-v0.1-spec-pack/` folder is preserved on disk and excluded from Git, as is `.lain/`.
- The release zip is built from an explicit allowlist; no archived, stale or historical document is in it (contents below).

## Git

Checked that `E:\ProjectGraph` was not a repository, ran `git init -b main`, staged with `git add -A`, and inspected the index before committing: 131 files; none under `.lain/`, `projectgraph-v0.1-spec-pack/`, `node_modules/`, `dist/`, `release/`, `test-results/`; no usernames, e-mail addresses, private keys or credential patterns in staged content. Committed with the machine's existing Git identity. No remote was added; nothing was pushed.

## Command output

### Environment (`node --version`, `npm --version`)

```text
v24.16.0
11.13.0
```

### 1. `npm run typecheck`

```text

> projectgraph@0.1.0-rc.1 typecheck
> tsc --noEmit -p tsconfig.json

typecheck exit=0
```

### 2. `npm test`

```text

> projectgraph@0.1.0-rc.1 test
> vitest run


 RUN  v4.1.12 E:/ProjectGraph


 Test Files  6 passed (6)
      Tests  78 passed (78)
   Start at  19:23:52
   Duration  1.19s (transform 952ms, setup 0ms, import 1.45s, tests 480ms, environment 1ms)

unit exit=0
```

### 3 + 4. `npm run build` (includes `verify-dist`: offline structure, CSP, embedded license and notices)

```text

> projectgraph@0.1.0-rc.1 build
> vite build && node scripts/verify-dist.mjs

vite v6.4.6 building for production...
transforming...
✓ 73 modules transformed.
rendering chunks...
[plugin vite:singlefile] 

[plugin vite:singlefile] Inlining: projectgraph-C0HgZYwT.js
[plugin vite:singlefile] Inlining: style-t1WA6LKx.css
computing gzip size...
dist/projectgraph.html  500.25 kB │ gzip: 150.56 kB
✓ built in 1.36s
verify-dist: dist\projectgraph.html
  size: 500253 bytes
  sha256: 12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4
  warning: String literals containing URLs (not loaded at runtime unless used): https://pro.reactflow.dev https://reactflow.dev https://github.com/xyflow/xyflow.git https://jorgebucaran.com https://github.com/d3/d3-color.git https://github.com/d3/d3-dispatch.git https://github.com/d3/d3-drag.git https://github.com/d3/d3-ease.git https://github.com/d3/d3-interpolate.git https://github.com/d3/d3-selection.git https://github.com/d3/d3-timer.git https://github.com/d3/d3-transition.git https://github.com/d3/d3-zoom.git https://github.com/facebook/react.git https://github.com/react/react.git https://github.com/pmndrs/zustand.git
  structural offline checks: passed (run the AT01 browser test for real evidence)
build exit=0
```

### 3. `PG_BROWSERS=msedge npx playwright test --reporter=list`

```text

Running 8 tests using 3 workers

(node:30680) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26408) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:32028) Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
(Use `node --trace-warnings ...` to show where the warning was created)
  ✓  2 [msedge] › tests\e2e\navigation.spec.ts:56:1 › AT07: search, filters, keyboard selection/editing, review/apply/export, focus, labels, 1024×768 (3.7s)
AT18 timings {"importToInteractiveMs":1092,"selectMedianMs":19,"saveMedianMs":21,"selectMs":[18,26,19,19,16,14,23],"saveMs":[40,21,13,23,17,21,14]}
  ✓  1 [msedge] › tests\e2e\limits.spec.ts:81:1 › AT18: 200 nodes / 400 edges — import-to-interactive and edit response (3.8s)
  ✓  4 [msedge] › tests\e2e\limits.spec.ts:118:1 › AT18: over-limit files are refused explicitly and the open project is kept (720ms)
  ✓  3 [msedge] › tests\e2e\offline.spec.ts:71:1 › AT01/AT02: offline create → two connected nodes → apply → download → fresh-context reimport (4.6s)
  ✓  5 [msedge] › tests\e2e\offline.spec.ts:161:1 › AT04/AT13: invalid import keeps the open project; draft blocks download (778ms)
  ✓  6 [msedge] › tests\e2e\offline.spec.ts:185:1 › AT15: untrusted text stays inert in the packaged app (506ms)
  ✓  7 [msedge] › tests\e2e\offline.spec.ts:205:1 › AT21: proposal review adds only selected items to the draft (675ms)
  ✓  8 [msedge] › tests\e2e\offline.spec.ts:219:1 › AT13: reimport never silently replaces draft or applied work (993ms)

  8 passed (9.0s)
e2e exit=0
```

### 5. `npm run release`

```text

> projectgraph@0.1.0-rc.1 release
> node scripts/package-release.mjs

package-release: release\ProjectGraph-v0.1.0-rc.1.zip (15 files)
package-release: 2734fdf82ff3fc91a9ffa8eb4dc8ebb1515f59c77728bfa17e616cf135f54820  ProjectGraph-v0.1.0-rc.1.zip
release exit=0
```

### 7. `npm audit`

```text
found 0 vulnerabilities
audit exit=0
```

### 8. Markdown contract unchanged by the cleanup (`diff -rq` against the preserved original pack)

The three differences are the changes approved in Supervisor Directive 003 (ADR-023 duplicate detection wording and code; skill template paths). Sample project, schema, templates, fixtures and the document parser are identical.

```text
== examples: identical to preserved original
== schemas: identical to preserved original
== templates: identical to preserved original
== tests/fixtures: identical to preserved original
== docs/DATA_FORMAT.md: Files docs/DATA_FORMAT.md and docs/DATA_FORMAT.md differ
== skills: Files skills/projectgraph/SKILL.md and skills/projectgraph/SKILL.md differ
== src/document: identical to preserved original
== src/domain: Files src/domain/proposal.ts and src/domain/proposal.ts differ
```

### 6. Determinism: fresh `git clone` of the commit (default `core.autocrlf=true`), `npm ci`, `npm run check`, browser tests, `npm run release`

```text
clone HEAD: 2d7416cb53f2af675e1c5ed337f121761765f93b  autocrlf=true
  run `npm fund` for details

found 0 vulnerabilities
      Tests  78 passed (78)
  sha256: 12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4
  structural offline checks: passed (run the AT01 browser test for real evidence)
check exit=0

  8 passed (8.0s)
package-release: release\ProjectGraph-v0.1.0-rc.1.zip (15 files)
package-release: 2734fdf82ff3fc91a9ffa8eb4dc8ebb1515f59c77728bfa17e616cf135f54820  ProjectGraph-v0.1.0-rc.1.zip
--- archive bytes preserved in clone:
archive identical
--- CRLF evidence preserved:
identical
```

SHA-256 of the artifacts in the working repository and in the clone (`sha256sum`):

```text
12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4 *dist/projectgraph.html
2734fdf82ff3fc91a9ffa8eb4dc8ebb1515f59c77728bfa17e616cf135f54820 *release/ProjectGraph-v0.1.0-rc.1.zip
12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4 *<clone>/rc1/dist/projectgraph.html
2734fdf82ff3fc91a9ffa8eb4dc8ebb1515f59c77728bfa17e616cf135f54820 *<clone>/rc1/release/ProjectGraph-v0.1.0-rc.1.zip
```

## Complete release contents (`ProjectGraph-v0.1.0-rc.1.zip`)

`SHA256SUMS.txt` inside the zip (SHA-256 of every other file):

```text
56fc314fc160bb0b9e87a38c158de1ddb6f36d148f2f4e5cdc527ae269be5c6f  CHANGELOG.md
c9b3bd675f8052e0b48eb9f32240fa4a45de2ab601f0c30817676e71c56bf5df  LICENSE
fa83c7d79edf52f36ed30e1399ae4dc8795de4fcbc1382cc0702eb1576d3ff4d  QUICKSTART.md
c2ebc6869cb924b20009ee815f85c9c5b0460dd2343d9541d8aafe046f4512e7  README.md
c49f1c564bf2e384ccdb9c4200372031aab0cf29c27de3008e54d4e5f78fd8fe  THIRD_PARTY_NOTICES.md
7ae640dd71ecc94282fc88c1e590f8aef7ffac4848900cbddcb6937bb08feb5e  example-project/.projectgraph/CONTINUATION.md
7406a1955815bfc47b5fbfd3aec065f170bf1fbaaeb7a109c167231c1535939c  example-project/.projectgraph/DECISIONS.md
adcc8dddedd7be5788e7d0f63197aeec97fe4a472615e4990a01fe0368cf1853  example-project/.projectgraph/HANDOFF.md
fb81c8cd47d089977b8cfaf92aa9474f9a67399ba9b2ff840742f95951860652  example-project/.projectgraph/PROJECT.md
12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4  projectgraph.html
438f49b8c70af8f96bbfa8a8a9c7cb9f0c3b5a176884255d136ce62748445f9f  skill/projectgraph/CONTINUATION.template.md
e200991820b8eb9534b0cf0ee1e18b89ba47ba992ad4c92ec41d5ba3e8305e09  skill/projectgraph/DECISION.template.md
da4efbc0403f8dba289c5249fddd71ada79aee198eec01d503df94f7fc96e888  skill/projectgraph/HANDOFF.template.md
2cb27a8e91bba0faeb94e85ab8771e38d6c6aae291ce43b2beb821bc5f0afacd  skill/projectgraph/SKILL.md
```

Plus `SHA256SUMS.txt` itself (15 entries in total). The zip's own checksum is in `release/ProjectGraph-v0.1.0-rc.1.zip.sha256`. `release/` and `dist/` are build output and are not committed; rebuild them with `npm ci && npm run check && npm run release`.

## How to reproduce this report

```sh
git clone <this repository> pg && cd pg
npm ci
npm run check
PG_BROWSERS=msedge npx playwright test    # PowerShell: $env:PG_BROWSERS='msedge'; npx playwright test
npm run release
```

Expected: the two SHA-256 values in the summary.
