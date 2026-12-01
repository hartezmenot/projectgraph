# ProjectGraph 0.1.0-rc.1 — Arch Linux takeover verification

Prepared 2026-11-30 (UTC) by DeepSeek V4.1 Flash on Arch Linux. This report supplements the historical Windows report [RC1_VERIFICATION.md](RC1_VERIFICATION.md); it does not replace it. **Not published; no Git remote exists.** Nothing below covers macOS or Safari.

Post-report update (2026-12-01): the owner began the M2 human review, read some items, applied some items, and did not complete it. The current M2 status is therefore **Partial**, not Pass. M1 remains **Not run** and M3 remains **Not run**. The M2 row below records the 2026-11-30 state; current results are in [MANUAL_TESTS.md](MANUAL_TESTS.md).

## Summary

| Item | Value |
|---|---|
| Repository root | `/mnt/win/ProjectGraph` (the Windows repository on an NTFS mount; the actual Git root) |
| Git branch | `main`; code commit `2d7416cb53f2af675e1c5ed337f121761765f93b`, preceding docs commit `3636a5291e308878af818916e1a8d405be412974`; no remote |
| Product code changed | No. Only documentation, evidence and handoff records were added. |
| OS / kernel | Arch Linux rolling, Linux `7.3.6-arch1-1` x86_64 |
| Hardware | AMD Ryzen 7 5700G, 16 CPUs, 15 GiB RAM |
| Node.js / npm | `v26.13.1` / `12.2.3` |
| Native browser | Mozilla Firefox `161.0` at `/usr/bin/firefox` |
| WebDriver | geckodriver `0.37.0` (downloaded to `/tmp/opencode/pg-native`, not installed system-wide) |
| `projectgraph.html` | 500,253 bytes, SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4` |
| Release ZIP | 563,343 bytes, 15 files, SHA-256 `e2b32a65a6abb939b4a21284b54582b6668d5e797cc8096f56d6e5c81c2059c8` (after the documentation status update below) |
| Typecheck | clean (exit 0) |
| Unit tests | **78 passed / 78** (6 files) |
| Playwright Firefox engine | **8 passed / 8** |
| Playwright Chromium | **8 passed / 8** |
| Native installed Firefox | **15/15** core journey + **15/15** proposal/handoff journey, against the release-zip HTML |
| `npm audit` | 0 vulnerabilities |
| Bundled license notices | 17 packages; `verify-dist` passed |
| Clean-clone reproduction | Commit `9ab3a47`: `npm ci` + `npm run check` reproduced the same HTML SHA-256 (final section). |

The HTML is byte-identical to the historical Windows build (`12e31271…`), even though this build ran on Linux with Node.js 26. The ZIP changed after the README/CHANGELOG status update; its new hash is recorded above and in `release/ProjectGraph-v0.1.0-rc.1.zip.sha256`.

## Environment and commands

```text
$ node --version
v26.13.1
$ npm --version
12.2.3
$ firefox --version
Mozilla Firefox 161.0
$ uname -srm
Linux 7.3.6-arch1-1 x86_64
```

`npm ci` installed 122 packages with `found 0 vulnerabilities`. npm 12 reported that esbuild's postinstall script was blocked by its `allowScripts` policy; the locked `@esbuild/linux-x64` platform binary was present and Vite built successfully. This is npm 12's default script policy, not a project defect.

### Typecheck

```text
$ npm run typecheck
> tsc --noEmit -p tsconfig.json
exit=0
```

### Unit tests

```text
$ npm test
 RUN  v4.1.12 /mnt/win/ProjectGraph
 Test Files  6 passed (6)
      Tests  78 passed (78)
   Duration  657ms
exit=0
```

### Production build and structural offline/license checks

```text
$ npm run build
vite v6.4.6 building for production...
✓ 73 modules transformed.
dist/projectgraph.html  500.25 kB │ gzip: 150.23 kB
✓ built in 991ms
verify-dist: dist/projectgraph.html
  size: 500253 bytes
  sha256: 12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4
  warning: String literals containing URLs (not loaded at runtime unless used): ...
  structural offline checks: passed (run the AT01 browser test for real evidence)
exit=0
```

The URL warning is the same known set of repository/license strings inside the embedded notices and React Flow attribution; the browser journeys fail on any non-`file:`/`data:`/`blob:` request.

### Playwright browser journeys

```text
$ PG_BROWSERS=firefox npx playwright test --reporter=list
8 passed (7.4s)
AT18 timings {"importToInteractiveMs":1041,"selectMedianMs":12,"saveMedianMs":11,...}

$ PG_BROWSERS=chromium npx playwright test --reporter=list
8 passed (3.8s)
AT18 timings {"importToInteractiveMs":555,"selectMedianMs":13,"saveMedianMs":11,...}
```

These are Playwright's bundled engines. They are regression coverage, **not** evidence for installed Firefox. The installed-browser evidence is below.

### Release and audit

```text
$ npm run release
package-release: release/ProjectGraph-v0.1.0-rc.1.zip (15 files)
package-release: e2b32a65a6abb939b4a21284b54582b6668d5e797cc8096f56d6e5c81c2059c8  ProjectGraph-v0.1.0-rc.1.zip

$ npm audit
found 0 vulnerabilities

$ npm run notices
THIRD_PARTY_NOTICES.md: 17 packages: @xyflow/react, @xyflow/system, classcat,
d3-color, d3-dispatch, d3-drag, d3-ease, d3-interpolate, d3-selection, d3-timer,
d3-transition, d3-zoom, react, react-dom, scheduler, use-sync-external-store, zustand
```

The release ZIP's `SHA256SUMS.txt` verified for all 14 listed files, and `unzip -t` reported no errors. The HTML inside the ZIP has the same SHA-256 as `dist/projectgraph.html`.

## Native installed Firefox 161.0

The application was copied from the release ZIP to a directory whose path contains a space and a non-ASCII character:

```text
/tmp/opencode/pg-native/PG test ü/projectgraph.html
file:///tmp/opencode/pg-native/PG%20test%20%C3%BC/projectgraph.html
```

It was opened in the **installed** `/usr/bin/firefox` (not Playwright's Firefox build), headless, through geckodriver/W3C WebDriver, with a fresh Firefox profile for each session. The harness is retained in [`docs/evidence/LINUX-2026-11-30/native-firefox-test.js`](evidence/LINUX-2026-11-30/native-firefox-test.js); the run log and JSON report are beside it.

### Core journey — 15/15 checks passed

1. The `file://` app loads in installed Firefox 161.0.
2. The browser identifies as `firefox` 161.0 on `linux`.
3. Two nodes and one rendered edge appear.
4. A real pointer drag moves the Settings node into the draft (`420 → 29`).
5. Review/Apply commits the draft.
6. The downloaded project has ID `demo-project`, revision 1, and one history entry.
7. The viewport `{x:20,y:30,zoom:1.2}` survives.
8. Logout is approved, at `(420,180)`, with its criterion text.
9. The `contains` relation survives.
10. The dragged position serializes as an integer.
11. No `selected`/`measured`/`dragging` state is serialized.
12. No runtime network resource entries in session 1.
13. A fresh Firefox session restores both nodes from the downloaded Markdown.
14. Re-export in the fresh session is byte-identical (2,190 bytes).
15. No runtime network resource entries in session 2.

The page's `performance.getEntriesByType('resource')` was empty in both sessions, consistent with the embedded CSP (`connect-src 'none'`) and the single-file build.

### Proposal, handoff, continuation and decision journey — 15/15 checks passed

1. Installed Firefox 161.0.
2. The fixture proposal opens the first-adoption review.
3. 20 selectable items are offered; all 20 are checked by default.
4. One item can be deselected before acceptance (`20 → 19`).
5. The selection applies as revision 1.
6. The adopted project is `notes-cli`, revision 1, with one history entry.
7. Nine adopted nodes are present.
8. Every adopted leaf remains `proposed`.
9. No evidence or review records are invented (`evidence=0 reviews=0`).
10. No node is verified.
11. The handoff uses revision 1 and writes `Not supplied` for empty fields.
12. The handoff does not claim tests passed.
13. The continuation snapshot is labelled proposed and contains the expected sections.
14. The decision entry is append-shaped with Decision/Reason/Consequences.
15. No runtime network resource entries.

Screenshots from the installed browser are in [`docs/evidence/LINUX-2026-11-30/screenshots/`](evidence/LINUX-2026-11-30/screenshots/). They show the graph, review diff, fresh-session import, proposal dialog, handoff dialog and applied adoption.

### Console and network caveat

Firefox/geckodriver does not expose the W3C browser-log API (`HTTP method not allowed`), so page console output was not captured programmatically in this native run. The geckodriver stdout contained only Firefox-internal experiment/`chrome://browser` messages, not application page errors. The Playwright Firefox-engine journey does assert zero page console errors. This native result therefore proves behavior and absence of network resource loads, not a complete console-log audit.

## Linux status against the acceptance tests

The Windows reports remain the detailed source for AT01–AT23. Linux adds or re-runs the following; it does not retroactively upgrade untested cases.

| Case | Linux evidence | Status |
|---|---|---|
| AT01 / AT02 | Native installed Firefox: create, two nodes, drag, review/apply, download, fresh-session reimport, byte-identical re-export; path with space and `ü` | **Pass (native, automated)** |
| AT04 / AT13 | Playwright Firefox + Chromium journeys: invalid import keeps the project; draft blocks download; reimport does not silently replace work | **Pass (engine-level)** |
| AT07 | Playwright Firefox + Chromium AT07 journey at 1024×768 | **Pass (engine-level)** |
| AT12 | Native review/apply and fresh-session reimport; review diff screenshot | **Pass (native apply path; diff content not exhaustively audited)** |
| AT14 / AT23 | Native handoff, continuation snapshot and decision entry downloads inspected; no false pass claim | **Partial** — archive-before-replace and a fresh human reader were not exercised on Linux |
| AT15 | Playwright Firefox + Chromium packaged-app untrusted-text journey | **Pass (engine-level)** |
| AT16 | Native installed Firefox 161.0 from the release ZIP, `file://`, path with space/non-ASCII; no network resources. macOS/Safari remains Not run. | **Linux pass (automated); platform matrix partial** |
| AT18 | Playwright Firefox: import-to-interactive 1,041 ms, selection median 12 ms, save median 11 ms; Chromium: 555 ms / 13 ms / 11 ms | **Pass** |
| AT19 / AT21 | Native proposal review: 20 items, one deselected, 9 nodes, all leaves proposed, no evidence/reviews, revision 1; Playwright AT21 journey | **UI path pass; human approval still Not run (M2)** |
| AT03, AT05, AT06, AT08–AT11, AT17, AT20, AT22 | Unit/Playwright coverage re-ran green; no new native-specific evidence | **Unchanged from the Windows reports** |

## Outstanding manual checks (not performed, not simulated)

| Check | Status | Why it is open |
|---|---|---|
| M1 — physical network disconnection on Arch Linux + Firefox | **Not run** | Needs a person to switch the network off; doing it in this session would end the agent connection. Procedure: [MANUAL_TESTS.md](MANUAL_TESTS.md#m1-linux--physical-network-disconnection-arch-linux--firefox). |
| M2 — real human review/approval of an adoption proposal | **Not run** | The decision must be a person's. The native run proves the UI path only. Procedure: [MANUAL_TESTS.md](MANUAL_TESTS.md#m2--human-review-of-an-agent-adoption-proposal-at19at21-human-step). |
| M3 — macOS + Safari | **Not run / unverified** | No Mac was available. Do not infer a pass from Playwright WebKit. |
| Linux + Firefox human visual smoke | **Not run** | The installed browser was driven automatically; a person has not yet clicked through it headed. |

## Remaining limitations

- The native Firefox run is automated and headless. It is installed Firefox, not Playwright's engine, but it is not a human visual smoke test.
- Page console logs were not available through geckodriver; only network-resource entries and observed behavior were checked.
- No physical network disconnection was performed. "Offline" here means `file://`, no external resource entries, and the embedded `connect-src 'none'` policy.
- macOS + Safari remains untested.
- No human has approved an adoption proposal; no human has reviewed this evidence.
- The product limits are unchanged: 200 nodes, 400 relations, 2 MiB per file; no autosave, merge, AI chat, CLI or server.
- The clean-clone result is recorded in the final section and in `HANDOFF.md`.

## Evidence files

All paths are relative to the repository root.

| File | Contents |
|---|---|
| [`evidence/LINUX-2026-11-30/native-firefox-test.js`](evidence/LINUX-2026-11-30/native-firefox-test.js) | Installed-Firefox core journey harness |
| [`evidence/LINUX-2026-11-30/native-firefox-adoption-test.js`](evidence/LINUX-2026-11-30/native-firefox-adoption-test.js) | Installed-Firefox proposal/handoff harness |
| [`evidence/LINUX-2026-11-30/native-firefox-release-run.log`](evidence/LINUX-2026-11-30/native-firefox-release-run.log) | Core run against the release-zip HTML |
| [`evidence/LINUX-2026-11-30/native-firefox-adoption-run.log`](evidence/LINUX-2026-11-30/native-firefox-adoption-run.log) | Proposal/handoff run |
| [`evidence/LINUX-2026-11-30/native-firefox-report.json`](evidence/LINUX-2026-11-30/native-firefox-report.json) | Core machine-readable result |
| [`evidence/LINUX-2026-11-30/native-firefox-adoption-report.json`](evidence/LINUX-2026-11-30/native-firefox-adoption-report.json) | Proposal/handoff machine-readable result |
| [`evidence/LINUX-2026-11-30/playwright-firefox.log`](evidence/LINUX-2026-11-30/playwright-firefox.log) | Playwright Firefox engine, 8/8 |
| [`evidence/LINUX-2026-11-30/playwright-chromium.log`](evidence/LINUX-2026-11-30/playwright-chromium.log) | Playwright Chromium, 8/8 |
| [`evidence/LINUX-2026-11-30/npm-check.log`](evidence/LINUX-2026-11-30/npm-check.log) | Typecheck + unit + build |
| [`evidence/LINUX-2026-11-30/npm-release.log`](evidence/LINUX-2026-11-30/npm-release.log) | Release packaging |
| [`evidence/LINUX-2026-11-30/npm-audit.log`](evidence/LINUX-2026-11-30/npm-audit.log) | Audit result |
| [`evidence/LINUX-2026-11-30/clean-clone-npm-ci.log`](evidence/LINUX-2026-11-30/clean-clone-npm-ci.log) | Clean-clone install |
| [`evidence/LINUX-2026-11-30/clean-clone-check.log`](evidence/LINUX-2026-11-30/clean-clone-check.log) | Clean-clone typecheck/unit/build |
| [`evidence/LINUX-2026-11-30/clean-clone-html.sha256`](evidence/LINUX-2026-11-30/clean-clone-html.sha256) | Clean-clone HTML hash |
| [`evidence/LINUX-2026-11-30/geckodriver-console-excerpt.txt`](evidence/LINUX-2026-11-30/geckodriver-console-excerpt.txt) | Firefox-internal console lines; no application page errors |
| [`evidence/LINUX-2026-11-30/screenshots/`](evidence/LINUX-2026-11-30/screenshots/) | Installed-Firefox screenshots |

## How to reproduce

```sh
cd /mnt/win/ProjectGraph
npm ci
npm run check
npx playwright install firefox chromium
PG_BROWSERS=firefox npx playwright test --reporter=list
PG_BROWSERS=chromium npx playwright test --reporter=list
npm run release
```

For the installed-Firefox run, place geckodriver on `PATH` or in `/tmp/opencode/pg-native/geckodriver`, extract the release ZIP, and run the retained harness with `PG_NATIVE_SOURCE` pointing at the extracted `projectgraph.html`. The harness expects `/usr/bin/firefox`, a writable `/tmp/opencode/pg-native`, and ports 4444 (geckodriver). Paths are machine-specific; adjust them if rerunning elsewhere.

## Clean-clone reproduction

Verified after commit `9ab3a4742ef8a3949f88172c2233a2c338b3b6bf` (`docs: record Arch Linux native Firefox verification`):

```text
$ git clone --no-local /mnt/win/ProjectGraph /tmp/opencode/pg-clean-clone
$ cd /tmp/opencode/pg-clean-clone
$ git rev-parse HEAD
9ab3a4742ef8a3949f88172c2233a2c338b3b6bf
$ npm ci
added 122 packages, and audited 123 packages in 1s
found 0 vulnerabilities
$ npm run check
 Test Files  6 passed (6)
      Tests  78 passed (78)
dist/projectgraph.html  500.25 kB
verify-dist: dist/projectgraph.html
  size: 500253 bytes
  sha256: 12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4
  structural offline checks: passed (run the AT01 browser test for real evidence)
$ sha256sum dist/projectgraph.html
12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4  dist/projectgraph.html
```

The clone was a real copy (`--no-local`) of the commit, not the working tree: it contained no `node_modules/`, `dist/`, `release/`, or untracked takeover files. npm 12 again blocked esbuild's postinstall script; the locked Linux platform binary was installed and the build succeeded. The product code is unchanged from `2d7416c`, so a fresh Linux clone reproduces the historical Windows HTML hash. The handoff commit that follows this verification commit is documentation-only.

## Verification statement

Everything above was produced by commands or WebDriver actions actually run for this report on 2026-11-30. No macOS/Safari result, physical disconnection, or human adoption approval is claimed. No product code was changed in this takeover.
