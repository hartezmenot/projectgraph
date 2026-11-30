# Handoff — ProjectGraph v0.1 / session 2026-11-30 #8 (Arch Linux takeover verification)

## Resume first

- Project ID and name: ProjectGraph v0.1.0-rc.1 (release candidate 1), data schema 1, contract edition 1.1. **Not published.**
- ProjectGraph schema/revision/sourceRef: This source repository has no `.projectgraph/` memory directory of its own; the bundled `example-project/.projectgraph/` is a sample, not this project's graph. Product code is at commit `2d7416cb53f2af675e1c5ed337f121761765f93b`; the Linux verification record is at commit `9ab3a4742ef8a3949f88172c2233a2c338b3b6bf`. The handoff commit follows that one and is documentation-only.
- Current task and approved node IDs: No implementation task is open and no node IDs apply to this repository. The takeover verification is complete; M1, M2 and M3 are human/other-machine gates.
- Next action: A person performs **M1-Linux** in [docs/MANUAL_TESTS.md](docs/MANUAL_TESTS.md) on this Arch Linux machine, using `release/ProjectGraph-v0.1.0-rc.1.zip` (HTML SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4`), then records the result in that file. After M1, perform **M2** with the proposal named there.
- Stop/decision condition: Do not create a remote, push, tag or publish until the owner explicitly approves. Do not claim macOS + Safari verification without native evidence.

## Repository and environment

- Branch / commit: `main`; product commit `2d7416cb53f2af675e1c5ed337f121761765f93b`; Linux verification commit `9ab3a4742ef8a3949f88172c2233a2c338b3b6bf`; no Git remote.
- Git identity: no repository identity was configured. The documentation commits reuse the identity recorded on the two existing commits, `hartezmenot <82534695+hartezmenot@users.noreply.github.com>`; no new or invented identity was used.
- Working tree: The verification report, evidence, README/CHANGELOG status and manual-test procedures are committed. This handoff, its byte-identical archive and the clean-clone evidence are in the final documentation-only commit. Untracked and left untouched: `ARCH_LINUX_CHECKLIST.md`, `DEEPSEEK_START_PROMPT.md`, `HANDOFF_TO_DEEPSEEK.md`, `ProjectGraph_DeepSeek_V4_1_Flash_Handoff.zip`, and `Claude outputs/` (unrelated GREM drafts, not ProjectGraph content).
- Runtime: Arch Linux rolling, Linux `7.3.6-arch1-1` x86_64, AMD Ryzen 7 5700G (16 CPUs), 15 GiB RAM, Wayland. Node.js `26.13.1`; npm `12.2.3`; native Mozilla Firefox `161.0` at `/usr/bin/firefox`; geckodriver `0.37.0` downloaded to `/tmp/opencode/pg-native` (not installed system-wide). Playwright browsers `firefox-1572` and `chromium-1254`.
- Memory file location and retention: root `HANDOFF.md` is the handoff of record. The previous handoff is archived byte-identically at `docs/handoffs/2026-11-13-session-7-HANDOFF.md` (SHA-256 `586d29455e6b627b25350575816872738999f1ec694b74c5dd0735d4127fb4e1`). The working tree is on the Windows NTFS mount `/mnt/win/ProjectGraph`; a clean Linux clone was also tested.
- State discrepancy: The previous handoff said Linux + Firefox was untested; that is now superseded by the automated native evidence below. Windows + Edge remains the historical platform record. The release ZIP hash changed from `2734fdf8…` to `e2b32a65…` only because the README/CHANGELOG status text changed; the HTML is unchanged. No product code changed in this session.

## Approved objective and guardrails

Take over ProjectGraph v0.1 from the prior agent, verify the actual repository and release on Arch Linux with native Firefox, fix only real defects, prepare the human adoption/offline gates and a reproducible GitHub RC1, and do **not** publish without explicit owner approval. Preserve history and the previous handoff; distinguish historical Windows evidence from new Linux evidence; never self-approve a human gate.

The locked architecture is unchanged (ADR-016–ADR-022): one offline `projectgraph.html`, React + TypeScript + React Flow, `file://`, no backend/server/CLI/database/OAuth/live AI, Markdown as authoritative memory. No feature, dependency, architecture or product-code change was made. The only tracked configuration change is a scoped `.gitignore` exception so verification logs under `docs/evidence/` are retained.

The portable ProjectGraph skill was installed for OpenCode at `~/.config/opencode/skills/projectgraph/` (`SKILL.md` plus the three templates; `SKILL.md` SHA-256 `2cb27a8e91bba0faeb94e85ab8771e38d6c6aae291ce43b2beb821bc5f0afacd`). This is an editor-environment convenience outside the repository, not proof of harness integration and not part of the release artifact.

## Completed and incomplete work

| Item / node / acceptance ID | Actual change | State | Files / evidence |
|---|---|---|---|
| Repository audit | Located the real Git root, branch, two prior commits, no remote, and the untracked takeover files; no history was rewritten | Done | `git log`, `git status` |
| Dependency install | `npm ci` installed 122 packages, 0 vulnerabilities; npm 12 blocked esbuild's postinstall script but the locked Linux binary was present | Done | [VERIFICATION-2026-11-30-linux.md](docs/VERIFICATION-2026-11-30-linux.md) |
| Typecheck | `npm run typecheck` exit 0 | Done | [npm-check.log](docs/evidence/LINUX-2026-11-30/npm-check.log) |
| Unit tests | `npm test`: 6 files, **78/78** passed | Done | [npm-check.log](docs/evidence/LINUX-2026-11-30/npm-check.log) |
| Build + structural checks | `dist/projectgraph.html` 500,253 bytes, SHA-256 `12e31271…`; offline/license structure passed | Done | [npm-check.log](docs/evidence/LINUX-2026-11-30/npm-check.log) |
| Playwright Firefox engine | 8/8 journeys passed | Done (engine-level) | [playwright-firefox.log](docs/evidence/LINUX-2026-11-30/playwright-firefox.log) |
| Playwright Chromium | 8/8 journeys passed | Done (engine-level) | [playwright-chromium.log](docs/evidence/LINUX-2026-11-30/playwright-chromium.log) |
| Native installed Firefox — core journey | 15/15 checks against the release-zip HTML, `file://` path with a space and `ü`: load, two nodes/edge, pointer drag, review/apply, download, fresh-session reimport, byte-identical re-export, no runtime network resources | Done (automated, headless) | [native-firefox-release-run.log](docs/evidence/LINUX-2026-11-30/native-firefox-release-run.log), [native-firefox-report.json](docs/evidence/LINUX-2026-11-30/native-firefox-report.json) |
| Native installed Firefox — proposal/handoff | 15/15 checks: 20 proposal items, one deselected, adoption at revision 1, 9 nodes, all leaves proposed, no evidence/reviews, handoff/continuation/decision downloads | Done (automated, headless) | [native-firefox-adoption-run.log](docs/evidence/LINUX-2026-11-30/native-firefox-adoption-run.log), [native-firefox-adoption-report.json](docs/evidence/LINUX-2026-11-30/native-firefox-adoption-report.json) |
| Release, audit, notices | ZIP 563,343 bytes, 15 files, SHA-256 `e2b32a65…`; `SHA256SUMS.txt` verified; `unzip -t` clean; `npm audit` 0; 17 bundled packages noticed | Done | [npm-release.log](docs/evidence/LINUX-2026-11-30/npm-release.log), [npm-audit.log](docs/evidence/LINUX-2026-11-30/npm-audit.log) |
| Clean-clone reproduction | Real clone of commit `9ab3a47`, `npm ci` + `npm run check`, same 500,253-byte HTML and same SHA-256 | Done | [clean-clone-check.log](docs/evidence/LINUX-2026-11-30/clean-clone-check.log) |
| M1 physical network disconnection | Not performed; it needs a person at the machine with the network physically off | **Not run** | [MANUAL_TESTS.md](docs/MANUAL_TESTS.md) |
| M2 human adoption review | Not performed; a script must not impersonate the reviewer | **Not run** | [MANUAL_TESTS.md](docs/MANUAL_TESTS.md) |
| M3 macOS + Safari | No Mac available; no result claimed | **Not run** | [MANUAL_TESTS.md](docs/MANUAL_TESTS.md) |
| Publication | No remote, push, tag or GitHub release | **Not performed** | — |

## Tests and verification

| Test / criterion | Command or procedure | Result | Source snapshot / environment | Retained evidence |
|---|---|---|---|---|
| Typecheck | `npm run typecheck` | Pass (exit 0) | commit `9ab3a47`, Arch Linux | [npm-check.log](docs/evidence/LINUX-2026-11-30/npm-check.log) |
| Unit tests | `npm test` | Pass, 78/78 | commit `9ab3a47`, Node 26.13.1 | [npm-check.log](docs/evidence/LINUX-2026-11-30/npm-check.log) |
| Build and offline/license checks | `npm run build` | Pass; HTML `12e31271…` | commit `9ab3a47` | [npm-check.log](docs/evidence/LINUX-2026-11-30/npm-check.log) |
| Playwright Firefox engine | `PG_BROWSERS=firefox npx playwright test --reporter=list` | Pass, 8/8 | Playwright Firefox 1572 | [playwright-firefox.log](docs/evidence/LINUX-2026-11-30/playwright-firefox.log) |
| Playwright Chromium | `PG_BROWSERS=chromium npx playwright test --reporter=list` | Pass, 8/8 | Playwright Chromium 1254 | [playwright-chromium.log](docs/evidence/LINUX-2026-11-30/playwright-chromium.log) |
| AT01/AT02 native path | geckodriver 0.37.0 + installed Firefox 161.0, release-zip HTML via `file://` | Pass, 15/15 automated checks | Arch Linux, headless | [native run](docs/evidence/LINUX-2026-11-30/native-firefox-release-run.log) |
| AT19/AT21 UI path | same native browser, fixture proposal | Pass, 15/15 automated checks; human decision still M2 | Arch Linux, headless | [adoption run](docs/evidence/LINUX-2026-11-30/native-firefox-adoption-run.log) |
| Clean clone | `git clone --no-local`, `npm ci`, `npm run check` | Pass; identical HTML hash | commit `9ab3a47` | [clean-clone-check.log](docs/evidence/LINUX-2026-11-30/clean-clone-check.log) |
| Audit | `npm audit` | 0 vulnerabilities | commit `9ab3a47` | [npm-audit.log](docs/evidence/LINUX-2026-11-30/npm-audit.log) |
| Human evidence review | — | **None performed** | — | — |

The detailed per-AT status and caveats are in [docs/VERIFICATION-2026-11-30-linux.md](docs/VERIFICATION-2026-11-30-linux.md). The native run is installed Firefox, not Playwright's engine, but it is automated and headless, not a human visual smoke test. Firefox/geckodriver did not expose the W3C browser-log API, so page console output was not captured natively; the Playwright Firefox journey does assert zero page console errors. No physical network disconnection was performed.

## Attempts, blockers and failures

- The first native harness run failed with `StaleElementReferenceError` after a React Flow re-render made the inspector element stale. The harness was changed to re-query the inspector and its fields after each state change; the rerun passed 15/15. This was a test-harness defect, not a product defect.
- `npm ci` under npm 12 reports esbuild's postinstall script as blocked by the default `allowScripts` policy. The locked `@esbuild/linux-x64` binary is installed and Vite builds; no workaround or dependency change was needed.
- geckodriver does not support the browser-log endpoint used by Selenium; the harness records this as INFO. Console-error coverage therefore comes from Playwright, not the native run.
- M1 cannot be completed in this session: it requires a person at the machine with the network physically off, outside this automated session.
- M2 requires human judgement about whether the proposal's claims match the fixture source. The native run proves the UI path only; it is not an approval.
- M3 requires macOS + Safari hardware that is not available.
- The untracked takeover files were not deleted, moved or committed. They are transfer material, not part of the release.

## Decisions and pending proposals

No new architecture decision was required, and no ADR was added or changed. ADR-016–ADR-026 remain in force. The Linux work is verification and documentation, not a scope change.

Pending owner decisions:

1. Whether to publish RC1 to GitHub, and under which account/repository. No remote exists and no publication has occurred.
2. The results of M1 (physical offline), M2 (human adoption review) and M3 (macOS + Safari). These remain open release gates.
3. What to do with the untracked takeover files (`HANDOFF_TO_DEEPSEEK.md`, `DEEPSEEK_START_PROMPT.md`, `ARCH_LINUX_CHECKLIST.md`, the transfer ZIP and `Claude outputs/`). They were preserved in place.

AT14/AT23 remains **Partial**: the native journey downloaded and inspected the handoff, continuation and decision files, but did not exercise archive-before-replace or a fresh human reader on Linux.

## Next sequence

1. A person performs M1-Linux using the procedure in [docs/MANUAL_TESTS.md](docs/MANUAL_TESTS.md) and records the date, tester, OS/Firefox version, HTML hash and result.
2. A person performs M2 against `docs/evidence/AT19-2026-11-12/initial-adoption/PROJECT.proposed.md` and records accepted/rejected items and any wrong claims.
3. If the owner approves publication, review [docs/VERIFICATION-2026-11-30-linux.md](docs/VERIFICATION-2026-11-30-linux.md) and [docs/RC1_VERIFICATION.md](docs/RC1_VERIFICATION.md), then create the remote and publish only with explicit authorization. M3 remains disclosed as untested unless a Mac supplies native evidence.
4. Optionally decide whether the takeover transfer files should be archived or removed from the working tree; do not delete them without the owner's instruction.

## Do not lose

- `PROJECT.md` is the only graph authority; the editor has no autosave, no merge, no writable “verified” status and no AI/backend/CLI.
- `applyDraft` re-validates the serialized result; duplicate warnings use feature identity (ADR-023); notices are required for every bundled package (ADR-024); LF line endings are pinned for reproducible builds (ADR-025).
- Archive `HANDOFF.md` byte-identically before replacing it. The session 7 archive is at `docs/handoffs/2026-11-13-session-7-HANDOFF.md`, SHA-256 `586d2945…`; earlier archives are unchanged.
- The current HTML is `dist/projectgraph.html`, 500,253 bytes, SHA-256 `12e31271…`. The current ZIP is `release/ProjectGraph-v0.1.0-rc.1.zip`, 563,343 bytes, 15 files, SHA-256 `e2b32a65…`. The ZIP contains the updated README and CHANGELOG but not `docs/`.
- The Linux native evidence is automated and headless; it does not replace M1, M2, M3 or a human visual smoke test.
- No Git remote exists. Do not infer publication from the presence of a release ZIP.
- The untracked takeover files are not repository content; preserve them until the owner decides.

## Delivery state

Local artifacts: `dist/projectgraph.html` (500,253 bytes, SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4`) and `release/ProjectGraph-v0.1.0-rc.1.zip` (563,343 bytes, 15 files, SHA-256 `e2b32a65a6abb939b4a21284b54582b6668d5e797cc8096f56d6e5c81c2059c8`), with a matching `.sha256` file. Remote publication: **not performed; no remote**. Required release gates remaining: M1, M2, M3, human review of the evidence, and owner publication approval. Handoff author/time: DeepSeek V4.1 Flash (implementation agent), 2026-11-30T18:34Z (2026-12-01 02:34 +0800).
