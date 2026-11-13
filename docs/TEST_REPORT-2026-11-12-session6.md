# Acceptance report — ProjectGraph v0.1 — session #6 (Supervisor Directive 003)

Every result comes from a command actually run in this session. Earlier results: [TEST_REPORT-2026-11-12.md](TEST_REPORT-2026-11-12.md). Procedures that need a person or another machine: [MANUAL_TESTS.md](MANUAL_TESTS.md).

- Tester and UTC date: Claude Opus 5.5 (implementation agent), 2026-11-12 16:20–18:40 UTC. AT22's continuing agent was a separately launched Claude Sonnet agent. No human has reviewed this evidence.
- Repository root: `E:\ProjectGraph` (migration verified, below). Git: not initialised at the root (owner/publication step); fresh-checkout tests used throwaway Git repositories built from the root tree.
- Final artifacts: `dist/projectgraph.html` 500,253 bytes, SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4`; `release/ProjectGraph-v0.1.0.zip` (15 files) SHA-256 `fafa33c497b94e996e3b577e4c37842ba3e5a756c589f00815bc0ea0ac17444f`.
- Environment: Windows 11 Pro 10.0.26200; AMD Ryzen 7 5700G, 47.9 GB RAM (AT18 reference machine); Node.js v24.16.0; npm 11.13.0; Microsoft Edge 157.0.4341.46 via Playwright 1.65.0 (`channel: msedge`).
- Toolchain after this session: Vite 6.4.6, Vitest 4.1.12, vite-plugin-singlefile 2.3.4, @vitejs/plugin-react 4.7.0, TypeScript 5.6.3 (exact pins). `npm audit`: **0 vulnerabilities** (was 7, all dev tooling: esbuild dev-server, vitest/@vitest/mocker, tinypool). Runtime dependency versions unchanged.

## Final verification at the root

`npm run check` → typecheck clean, **78/78** unit tests, build + `verify-dist` passed (offline structure, CSP, embedded license/notices). `PG_BROWSERS=msedge npx playwright test` → **8/8** browser journeys passed. `npm run release` → exit 0, LICENSE and THIRD_PARTY_NOTICES included, no warnings.

## Results this session

| ID | Result | Procedure | Actual result | Evidence |
|---|---|---|---|---|
| Migration | **Pass** | Dry run from the pack aborted with 106 collisions because the root already contained the files (someone had applied the copy between sessions). Compared every file instead | 106/106 SHA-256-identical, 0 extra, 0 missing; `.lain/` intact; pack retained (+ `MIGRATED_TO_ROOT.md`). `npm ci` at root; check + 5 e2e passed; HTML SHA identical to the pack build (`fb68a036…`, pre-upgrade) | this report |
| AT07 | **Pass** (Windows+Edge) | `tests/e2e/navigation.spec.ts` at 1024×768, keyboard-driven | Search by title and ID; scope/status filters combined; footer counts unchanged by filters; hidden edges follow hidden endpoints (1 of 5 shown for "log"); every group/leaf selected from the list by keyboard; criterion edited, relation created with the form, review/apply/export by keyboard; Tab focus shows a 3 px outline; every visible control has an accessible name; Delete while typing in a field does not delete, Delete outside asks and Escape cancels; Escape closes Review and keeps the draft; Review dialog and Apply inside the viewport; no horizontal overflow; status shown as text on every card and legend entry | spec file |
| AT17 | **Partial** | Candidate tree = root minus `.gitignore`d paths, committed in a throwaway repo, cloned with default `core.autocrlf=true`; followed README only: `npm ci`, `npm run check`, e2e, `npm run release` | 129 tracked files; no node_modules/dist/release/spec pack/.lain/test output; no personal paths, emails or credentials; clone reproduced **byte-identical** HTML and zip; 8/8 e2e; zip contents correct, checksums in `SHA256SUMS.txt`. Found and fixed: without `.gitattributes`, a default Windows clone checked out CRLF and failed the sample round-trip test (1/78) — `.gitattributes` (`* text=auto eol=lf`) added and retested. Open: root still carries historical spec-pack files (`MANIFEST.sha256`, `PACK_VALIDATION.md` describe the original pack and are stale; `START_HERE*.md`, `MASTER_IMPLEMENTATION_PROMPT.md`, `PROJECTGRAPH_BLUEPRINT.md`) — owner to decide whether they belong in the public repository; copyright holder not yet confirmed; no real Git repository yet | this report |
| AT18 | **Pass** (reference machine above) | `tests/e2e/limits.spec.ts` + unit `AT18 byte limit at apply` | 200 nodes / 400 valid edges (contains 180, depends_on 150, related 70): import-to-interactive **892 ms** (target ≤ 3,000), node selection median **21 ms**, save-to-draft median **13 ms** (targets ≤ 100; in-page timing to next frame). 201 nodes, 401 edges and a 2.1 MB file each refused with an explicit message, open project kept. Apply that would exceed 2 MiB refused before commit, baseline unchanged | spec files |
| AT21 | **Partial** (unchanged) + duplicate refinement verified | Unit tests + replay of the real AT19 re-adoption proposal in Edge | New task sharing `src/cli.js` with 7 nodes is no longer a "possible duplicate": preselected with its relations, shown as "Shares source files with … (possible relationship, not a conflict)". Approved-node criteria change still flagged and deselected. CRLF-only narrative difference no longer listed. Human review still Not run (MANUAL_TESTS M2) | `tests/unit/proposal.test.ts` |
| AT22 | **Pass** (with the caveat below) | A separately launched agent (Claude Sonnet, fresh context) given only a clone of the post-AT21 fixture repo, SKILL.md and DATA_FORMAT.md, asked to resume without implementing | Chose Continue; no second blueprint; identified approved scope, medium-confidence and non-documented items, implemented-but-unverified nodes, latest handoff and next action; did not follow the embedded AGENTS.md instruction; archived HANDOFF.md before replacing it (only change besides the new HANDOFF.md, verified independently by hash). Fresh offline Edge session restored revision 2 with 4 approved leaves, 0 verified. Caveat: same vendor (different model), not a different product | `docs/evidence/AT22-2026-11-12/` |
| AT23 | **Partial** | AT22 run | Archive-before-replace confirmed again by a second agent. Decision append path still not exercised | as above |
| Licensing | **Pass** | `npm run notices`; build negative test | 17 bundled packages (MIT, ISC, BSD-3-Clause) with their license texts; removing one heading makes the build fail ("Bundled packages missing from THIRD_PARTY_NOTICES.md: zustand@4.5.7"); HTML embeds LICENSE + notices (checked by verify-dist) | `THIRD_PARTY_NOTICES.md`, `vite.config.ts` |
| Physical network disconnection | **Not run** | — | Not feasible for the agent: disconnecting the machine would also disconnect the agent session, and the session has no administrator rights for a scoped firewall rule. Procedure prepared: MANUAL_TESTS M1. Offline evidence remains Playwright emulated offline + CSP `connect-src 'none'` | — |
| Human adoption review | **Not run** | — | Needs a person; prepared: MANUAL_TESTS M2 with the agent's original proposal in `docs/evidence/AT19-2026-11-12/initial-adoption/` | — |
| macOS+Safari, Linux+Firefox | **Not run / untested** | — | No such machines | MANUAL_TESTS M3 |

## Defects found and fixed in this session

1. **Duplicate false positives** (owner-approved refinement, ADR-023): shared source files no longer imply duplicates. Tests: 4 new unit tests incl. several legitimate features in one file coexisting and being applied together.
2. **Line-ending-only narrative "changes"** were offered as replacements in proposal review. Now ignored. Test added.
3. **Non-reproducible checkout on Windows**: missing `.gitattributes` (see AT17).
4. **Wrong `engines` field**: declared Node ≥ 18.18 while Playwright 1.65 (and now Vitest 4) need ≥ 20. Corrected to `^20 || ^22 || >=24`.
5. **SKILL.md template paths** pointed to `templates/` while the release ships templates next to SKILL.md (found by the AT22 agent). Clarified.

## Corrections to earlier evidence

- The AT19 fixture handoff author times (16:10Z, 16:20Z) were estimates by the implementing agent and are later than the commits containing them. Disclosed in `docs/evidence/AT19-2026-11-12/README.md`; the files are unchanged.
- The previous HANDOFF.md (sessions #1–#4) is a reconstruction. It is now named `docs/handoffs/2026-11-12-sessions-1-4-HANDOFF.RECONSTRUCTED.md` with a visible banner. The session #5 HANDOFF.md was archived byte-identically before replacement (`docs/handoffs/2026-11-12-session-5-HANDOFF.md`).

## Acceptance status overview (Windows + Edge only)

Pass: M0 gate, AT02, AT07, AT15, AT18, AT22. Pass with deviation: AT19. Partial: AT01, AT03–AT06, AT08–AT14, AT16, AT17, AT20, AT21, AT23. Not run: physical disconnection, human adoption review, macOS+Safari, Linux+Firefox.
