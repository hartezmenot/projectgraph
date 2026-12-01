# Handoff — ProjectGraph v0.1 / session 2026-12-01 #10 (owner accepts RC for now)

## Resume first

- Project ID and name: ProjectGraph v0.1.0-rc.1 (release candidate 1), data schema 1, contract edition 1.1. **Not published.**
- ProjectGraph schema/revision/sourceRef: This source repository has no `.projectgraph/` memory directory of its own; the bundled `example-project/.projectgraph/` is a sample, not this project's graph. Product code is at `2d7416cb53f2af675e1c5ed337f121761765f93b`; Linux verification is at `9ab3a4742ef8a3949f88172c2233a2c338b3b6bf`; publication preparation is at `609f6de415b286fe1af8f15a27cb6f65984c83f6`; the session-9 handoff commit is `ad5c6b2412e61044b076eb177dd81af89d31571e`; this handoff is committed after those.
- Current task and approved node IDs: No implementation task is open and no node IDs apply to this repository. The owner reviewed the app, found it hard to use, and accepted the release candidate for now while keeping it unpublished. M1 remains **Not run**, M2 is **Partial**, M3 remains **Not run**.
- Next action: None for the product unless the owner reopens publication. If publication is reopened, finish the M2 review and perform M1-Linux, record the results in [docs/MANUAL_TESTS.md](docs/MANUAL_TESTS.md), re-check the frozen hashes, and then follow [docs/PUBLICATION_CHECKLIST.md](docs/PUBLICATION_CHECKLIST.md).
- Stop/decision condition: Do not create a remote, push, tag or publish without a new explicit owner decision. Do not mark M1 or M2 `Pass` without the required evidence, and do not claim macOS + Safari support.

## Repository and environment

- Branch / commit: `main`; product commit `2d7416cb53f2af675e1c5ed337f121761765f93b`; Linux verification commit `9ab3a4742ef8a3949f88172c2233a2c338b3b6bf`; publication-preparation commit `609f6de415b286fe1af8f15a27cb6f65984c83f6`; session-9 handoff commit `ad5c6b2412e61044b076eb177dd81af89d31571e`; no Git remote.
- Git identity: the repository-local identity remains `hartezmenot <82534695+hartezmenot@users.noreply.github.com>`, reused from the existing commits.
- Working tree: the owner-decision documentation updates are committed. Untracked and left untouched: `ARCH_LINUX_CHECKLIST.md`, `DEEPSEEK_START_PROMPT.md`, `HANDOFF_TO_DEEPSEEK.md`, `ProjectGraph_DeepSeek_V4_1_Flash_Handoff.zip`, and `Claude outputs/` (unrelated GREM drafts, not ProjectGraph content).
- Runtime: Arch Linux rolling, Linux `7.3.6-arch1-1` x86_64, AMD Ryzen 7 5700G (16 CPUs), 15 GiB RAM, Wayland. Node.js `26.13.1`; npm `12.2.3`; native Mozilla Firefox `161.0`; geckodriver `0.37.0` in `/tmp/opencode/pg-native`. Playwright browsers `firefox-1572` and `chromium-1254`.
- Memory file location and retention: root `HANDOFF.md` is the handoff of record. The session-9 handoff is archived byte-identically at `docs/handoffs/2026-12-01-session-9-HANDOFF.md` (SHA-256 `f109c17f5c9bdc25eed52aa53ced7690fd7edc5fe52293d9756ceccefd8243ec`); the session-8 archive is `docs/handoffs/2026-11-30-session-8-HANDOFF.md` (SHA-256 `d6dc4b60…`). Earlier archives are unchanged.
- State discrepancy: The session-9 handoff recorded M2 as **Not run**. The owner has since started it without completing it, so the current record is **Partial**. No product code, dependency, architecture or release artifact changed. The owner also reported that the UI felt hard to use; that is recorded as feedback, not as a defect fix.

## Approved objective and guardrails

Prepare the GitHub publication materials without publishing, preserve the verified release candidate byte-for-byte, and keep the five takeover files untouched. The owner has now accepted the RC for the time being and chosen to keep it unpublished; macOS remains untested and was not added.

The locked architecture is unchanged (ADR-016–ADR-022): one offline `projectgraph.html`, React + TypeScript + React Flow, `file://`, no backend/server/CLI/database/OAuth/live AI, Markdown as authoritative memory. No feature, dependency, architecture or product-code change was made, and no ADR was added.

## Completed and incomplete work

| Item / node / acceptance ID | Actual change | State | Files / evidence |
|---|---|---|---|
| Owner review and M2 | Owner opened the proposal, read some, applied some items, and did not complete the review; reviewer recorded as “Owner (role only)”; counts and claim assessment not recorded | **Partial** | [MANUAL_TESTS.md](docs/MANUAL_TESTS.md) |
| Owner decision | Accepted the RC for now, reported the UI felt hard to use, and chose to keep the release unpublished; macOS remains untested | Done (owner decision) | [MANUAL_TESTS.md](docs/MANUAL_TESTS.md), [PUBLICATION_CHECKLIST.md](docs/PUBLICATION_CHECKLIST.md) |
| Current-status documents | Updated M2 from Not run to Partial, added the owner acceptance, retained M1/M3 Not run and AT14/AT23 Partial | Done | [RELEASE.md](docs/RELEASE.md), [RELEASE_NOTES-v0.1.0-rc.1.md](docs/RELEASE_NOTES-v0.1.0-rc.1.md), [ACCEPTANCE_TESTS.md](docs/ACCEPTANCE_TESTS.md), [VERIFICATION-2026-11-30-linux.md](docs/VERIFICATION-2026-11-30-linux.md) |
| Frozen artifact | HTML and ZIP hashes remain unchanged | Verified | [artifact-audit.txt](docs/evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt) |
| M1 physical network disconnection | Not performed; it needs a person at the machine with the network physically off | **Not run** | [MANUAL_TESTS.md](docs/MANUAL_TESTS.md) |
| M3 macOS + Safari | No Mac available; macOS was not added or tested | **Not run** | [MANUAL_TESTS.md](docs/MANUAL_TESTS.md) |
| Publication | No remote, push, tag or GitHub release | **Not performed** | [PUBLICATION_CHECKLIST.md](docs/PUBLICATION_CHECKLIST.md) |

## Tests and verification

| Test / criterion | Command or procedure | Result | Source snapshot / environment | Retained evidence |
|---|---|---|---|---|
| Frozen artifact hashes | `sha256sum dist/projectgraph.html release/ProjectGraph-v0.1.0-rc.1.zip` | Pass; HTML `12e31271…`, ZIP `e2b32a65…` | 2026-12-01, Arch Linux | [artifact-audit.txt](docs/evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt) |
| ZIP structure and checksums | `unzip -t`, `sha256sum -c SHA256SUMS.txt` | Pass; 15 files; 14 listed checksums verify | 2026-12-01, Arch Linux | [artifact-audit.txt](docs/evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt) |
| Documentation links and anchors | Local Markdown link checker over current status documents | Pass; no broken local links or anchors | 2026-12-01, Arch Linux | Command output in this session |
| Takeover files unchanged | `sha256sum` of the five untracked items | Pass; hashes match the pre-work audit | 2026-12-01, Arch Linux | [artifact-audit.txt](docs/evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt) |
| Product test suite | — | **Not re-run** — no product code changed | — | Prior Linux evidence |
| Human M2 review | Owner opened, read some, applied some items | **Partial** — not completed; no final approval | 2026-12-01, owner | [MANUAL_TESTS.md](docs/MANUAL_TESTS.md) |

The detailed per-AT status remains in [VERIFICATION-2026-11-30-linux.md](docs/VERIFICATION-2026-11-30-linux.md). The native Linux evidence is automated and headless, not a human visual smoke test. The owner's partial M2 review is not a completed human adoption approval.

## Attempts, blockers and failures

- M2 was started but not completed. The owner applied some items but did not finish the review; no accepted/rejected counts, wrong-claim assessment or final approval were recorded. The row is **Partial**, not Pass.
- The owner reported that the UI felt hard to use. This is recorded as feedback for future work; no product change was made in this pass.
- M1 cannot be completed without a person at the machine with the network physically off.
- M3 cannot be completed without macOS + Safari hardware. macOS was not added or claimed.
- Publication was not attempted. The owner chose to accept the RC for now and keep it unpublished.
- The ZIP's `README.md` still links to the source-repository path `skills/projectgraph/SKILL.md` while the bundle uses `skill/projectgraph/SKILL.md`. The frozen ZIP was not rebuilt; the defect is disclosed and the install guide gives the correct path.
- The untracked takeover files were not deleted, moved or committed.

## Decisions and pending proposals

No new architecture decision was required, and no ADR was added or changed. ADR-016–ADR-026 remain in force.

Owner decision (2026-12-01): accept the release candidate for now, keep it unpublished, and leave macOS untested. This is an owner acceptance, **not** a completed M2 approval, a Pass for M1/M3, or authorization to publish.

Pending only if publication is reopened:

1. Finish the M2 review and record the actual accepted/rejected items and claim assessment.
2. Perform M1-Linux and record the physical network state, tester, HTML hash and observed result.
3. Confirm the license holder, GitHub account/repository, tag `v0.1.0-rc.1`, and pre-release type.
4. Explicitly authorize publication.
5. Decide what to do with the five untracked takeover files.

AT14/AT23 remains **Partial**: the native journey downloaded and inspected the handoff, continuation and decision files, but did not exercise archive-before-replace or a fresh human reader.

## Next sequence

1. No product action is required while the owner keeps the RC unpublished.
2. If publication is reopened, finish the M2 review and record the actual outcome in [docs/MANUAL_TESTS.md](docs/MANUAL_TESTS.md).
3. Perform M1-Linux on this machine and record the network state, tester, OS/Firefox version, HTML hash and result.
4. Re-check the frozen artifact hashes, update the release notes and this handoff, then follow [docs/PUBLICATION_CHECKLIST.md](docs/PUBLICATION_CHECKLIST.md) only after explicit authorization.
5. M3 remains **Not run** unless a Mac supplies native Safari evidence. AT14/AT23 remains **Partial** unless the missing human evidence is supplied.
6. Decide separately whether the takeover transfer files should be archived or removed; do not delete them without the owner's instruction.

## Do not lose

- `PROJECT.md` is the only graph authority; the editor has no autosave, no merge, no writable “verified” status and no AI/backend/CLI.
- `applyDraft` re-validates the serialized result; duplicate warnings use feature identity (ADR-023); notices are required for every bundled package (ADR-024); LF line endings are pinned for reproducible builds (ADR-025).
- Archive `HANDOFF.md` byte-identically before replacing it. The session-9 archive is at `docs/handoffs/2026-12-01-session-9-HANDOFF.md`, SHA-256 `f109c17f…`.
- The current HTML is `dist/projectgraph.html`, 500,253 bytes, SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4`. The current ZIP is `release/ProjectGraph-v0.1.0-rc.1.zip`, 563,343 bytes, 15 files, SHA-256 `e2b32a65a6abb939b4a21284b54582b6668d5e797cc8096f56d6e5c81c2059c8`. The ZIP contains the updated README and CHANGELOG but not `docs/`.
- The skill and three templates are in the ZIP under `skill/projectgraph/`. The ZIP README's `skills/projectgraph/` link is a known documentation defect; use `skill/projectgraph/SKILL.md` or the install guide.
- M1 is **Not run**, M2 is **Partial**, M3 is **Not run**, macOS + Safari is **untested**, and AT14/AT23 is **Partial**. Do not upgrade these labels without the stated evidence.
- The owner's usability feedback is not a verification result and does not authorize product changes.
- No Git remote exists. Do not infer publication from the presence of a release ZIP.
- The untracked takeover files are not repository content; preserve them until the owner decides.

## Delivery state

Local artifacts: `dist/projectgraph.html` (500,253 bytes, SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4`) and `release/ProjectGraph-v0.1.0-rc.1.zip` (563,343 bytes, 15 files, SHA-256 `e2b32a65a6abb939b4a21284b54582b6668d5e797cc8096f56d6e5c81c2059c8`), with a matching `.sha256` file. Remote publication: **not performed; no remote**. The owner has accepted the RC for now and kept it unpublished. Remaining gates if publication is reopened: finish M2, perform M1, keep M3 Not run or supply Mac evidence, re-check the frozen artifact, and obtain explicit publication authorization. Handoff author/time: DeepSeek V4.1 Flash (implementation agent), 2026-12-01T02:42Z.
