# Handoff — ProjectGraph v0.1 / session 2026-12-01 #9 (publication preparation)

## Resume first

- Project ID and name: ProjectGraph v0.1.0-rc.1 (release candidate 1), data schema 1, contract edition 1.1. **Not published.**
- ProjectGraph schema/revision/sourceRef: This source repository has no `.projectgraph/` memory directory of its own; the bundled `example-project/.projectgraph/` is a sample, not this project's graph. Product code is at commit `2d7416cb53f2af675e1c5ed337f121761765f93b`; the Linux verification record is at `9ab3a4742ef8a3949f88172c2233a2c338b3b6bf`; the publication-preparation documents are at `609f6de415b286fe1af8f15a27cb6f65984c83f6`; this handoff is committed after that one.
- Current task and approved node IDs: No implementation task is open and no node IDs apply to this repository. Engineering verification is approved; publication preparation is complete, but M1, M2 and M3 remain human/other-machine gates.
- Next action: A person performs **M1-Linux** in [docs/MANUAL_TESTS.md](docs/MANUAL_TESTS.md) on this Arch Linux machine, using `release/ProjectGraph-v0.1.0-rc.1.zip` (HTML SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4`), then records the result in that file. After M1, perform **M2** with the proposal named there.
- Stop/decision condition: Do not create a remote, push, tag or publish until genuine M1/M2 results are recorded and the owner explicitly authorizes publication. Do not claim macOS + Safari or a full AT14/AT23 pass without native/human evidence.

## Repository and environment

- Branch / commit: `main`; product commit `2d7416cb53f2af675e1c5ed337f121761765f93b`; Linux verification commit `9ab3a4742ef8a3949f88172c2233a2c338b3b6bf`; publication-preparation commit `609f6de415b286fe1af8f15a27cb6f65984c83f6`; no Git remote.
- Git identity: the repository-local identity remains `hartezmenot <82534695+hartezmenot@users.noreply.github.com>`, reused from the existing commits. No new or invented identity was used.
- Working tree: the publication-preparation documents are committed. This handoff and the byte-identical session-8 archive are the final documentation-only commit. Untracked and left untouched: `ARCH_LINUX_CHECKLIST.md`, `DEEPSEEK_START_PROMPT.md`, `HANDOFF_TO_DEEPSEEK.md`, `ProjectGraph_DeepSeek_V4_1_Flash_Handoff.zip`, and `Claude outputs/` (unrelated GREM drafts, not ProjectGraph content).
- Runtime: Arch Linux rolling, Linux `7.3.6-arch1-1` x86_64, AMD Ryzen 7 5700G (16 CPUs), 15 GiB RAM, Wayland. Node.js `26.13.1`; npm `12.2.3`; native Mozilla Firefox `161.0` at `/usr/bin/firefox`; geckodriver `0.37.0` downloaded to `/tmp/opencode/pg-native` (not installed system-wide). Playwright browsers `firefox-1572` and `chromium-1254`.
- Memory file location and retention: root `HANDOFF.md` is the handoff of record. The previous handoff is archived byte-identically at `docs/handoffs/2026-11-30-session-8-HANDOFF.md` (SHA-256 `d6dc4b609f47154e5c14c0be45b7aabc2062bf70d709ab82f484ed48b575ca8b`). Earlier archives are unchanged.
- State discrepancy: The session-8 handoff said publication preparation was still pending; that is now done. No product code, dependency, architecture or release artifact changed in this session. The frozen HTML/ZIP hashes still match the engineering-verified artifact.

## Approved objective and guardrails

Prepare the GitHub publication materials without publishing: audit whether the ProjectGraph skill and templates are accessible to new users, add installation guidance, make the M1/M2 recording requirements explicit, check the AT14/AT23 and macOS/Safari disclosures, and draft the publication checklist and release notes. Preserve the verified release candidate byte-for-byte and keep the five takeover files untouched.

The locked architecture is unchanged (ADR-016–ADR-022): one offline `projectgraph.html`, React + TypeScript + React Flow, `file://`, no backend/server/CLI/database/OAuth/live AI, Markdown as authoritative memory. No feature, dependency, architecture or product-code change was made, and no ADR was added. Engineering verification was approved; public release was not.

## Completed and incomplete work

| Item / node / acceptance ID | Actual change | State | Files / evidence |
|---|---|---|---|
| Release artifact audit | Confirmed the ZIP has 15 files, including `skill/projectgraph/SKILL.md` and all three templates; their hashes match `skills/projectgraph/` and `templates/` | Done | [artifact-audit.txt](docs/evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt) |
| Skill install guidance | Added project-local and global install paths, bundle-vs-source path note, explicit fallback, verification steps and removal notes | Done | [INSTALLING-THE-SKILL.md](docs/INSTALLING-THE-SKILL.md) |
| Publication checklist | Added gated checklist covering owner decisions, manual evidence, artifact verification, tag preparation, publication and stop conditions | Done | [PUBLICATION_CHECKLIST.md](docs/PUBLICATION_CHECKLIST.md) |
| Release notes draft | Added not-published release notes with download/verify steps, tested environments, manual-gate status and known limitations | Done | [RELEASE_NOTES-v0.1.0-rc.1.md](docs/RELEASE_NOTES-v0.1.0-rc.1.md) |
| Manual-test instructions | Added a gate-status table, minimum evidence requirements, and explicit recording locations; the M1-Linux procedure was already present | Done | [MANUAL_TESTS.md](docs/MANUAL_TESTS.md) |
| AT14/AT23 and macOS/Safari disclosure | Rechecked and aligned the status in acceptance tests, release scope, release notes, README and changelog | Done | [ACCEPTANCE_TESTS.md](docs/ACCEPTANCE_TESTS.md), [RELEASE.md](docs/RELEASE.md) |
| Frozen artifact | HTML and ZIP hashes unchanged after the docs work | Verified | [artifact-audit.txt](docs/evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt) |
| M1 physical network disconnection | Not performed; it needs a person at the machine with the network physically off | **Not run** | [MANUAL_TESTS.md](docs/MANUAL_TESTS.md) |
| M2 human adoption review | Not performed; a script must not impersonate the reviewer | **Not run** | [MANUAL_TESTS.md](docs/MANUAL_TESTS.md) |
| M3 macOS + Safari | No Mac available; no result claimed | **Not run** | [MANUAL_TESTS.md](docs/MANUAL_TESTS.md) |
| Publication | No remote, push, tag or GitHub release | **Not performed** | [PUBLICATION_CHECKLIST.md](docs/PUBLICATION_CHECKLIST.md) |

## Tests and verification

| Test / criterion | Command or procedure | Result | Source snapshot / environment | Retained evidence |
|---|---|---|---|---|
| Frozen artifact hashes | `sha256sum dist/projectgraph.html release/ProjectGraph-v0.1.0-rc.1.zip` | Pass; HTML `12e31271…`, ZIP `e2b32a65…` | 2026-12-01, Arch Linux | [artifact-audit.txt](docs/evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt) |
| ZIP structure and checksums | `unzip -l`, `unzip -t`, `sha256sum -c SHA256SUMS.txt` | Pass; 15 files; 14 listed checksums verify | 2026-12-01, Arch Linux | [artifact-audit.txt](docs/evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt) |
| Skill and templates in ZIP | Compare repository and ZIP hashes for `SKILL.md` and three templates | Pass; all four match | 2026-12-01, Arch Linux | [artifact-audit.txt](docs/evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt) |
| ZIP documents match source | Hash `README.md`, `CHANGELOG.md`, `QUICKSTART.md` in ZIP and repository | Pass; all match | 2026-12-01, Arch Linux | [artifact-audit.txt](docs/evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt) |
| Documentation links and anchors | Local Markdown link checker over user-facing and release documents | Pass; no broken local links or anchors | 2026-12-01, Arch Linux | Command output in this session |
| Takeover files unchanged | `sha256sum` of the five untracked items | Pass; hashes match the pre-work audit | 2026-12-01, Arch Linux | [artifact-audit.txt](docs/evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt) |
| Human evidence review | — | **None performed** | — | — |

The detailed per-AT status and caveats remain in [VERIFICATION-2026-11-30-linux.md](docs/VERIFICATION-2026-11-30-linux.md). The native Linux evidence is automated and headless, not a human visual smoke test. The docs-only work does not change the engineering verification record.

## Attempts, blockers and failures

- The ZIP's `README.md` links to the source-repository path `skills/projectgraph/SKILL.md`, but the extracted bundle uses `skill/projectgraph/SKILL.md`. The bundle's `QUICKSTART.md` already uses the correct path. The frozen ZIP was not rebuilt because that would replace the engineering-verified artifact without owner approval and re-verification. The defect is disclosed in the publication checklist and release notes, and [INSTALLING-THE-SKILL.md](docs/INSTALLING-THE-SKILL.md) supplies the correct path.
- Only OpenCode's global skill discovery was exercised (`~/.config/opencode/skills/projectgraph/`). The Claude Code-compatible and `.agents` paths in the guide are conventional locations, not tested integrations.
- M1 cannot be completed in this session: it requires a person at the machine with the network physically off, outside this automated session.
- M2 requires human judgement about whether the proposal's claims match the fixture source. The native run proves the UI path only; it is not an approval.
- M3 requires macOS + Safari hardware that is not available.
- The untracked takeover files were not deleted, moved or committed. They are transfer material, not part of the release.

## Decisions and pending proposals

No new architecture decision was required, and no ADR was added or changed. ADR-016–ADR-026 remain in force. This work is documentation and release preparation, not a scope change.

Pending owner decisions:

1. Whether to publish RC1 to GitHub, and under which account/repository. No remote exists and no publication has occurred.
2. The results of M1 (physical offline), M2 (human adoption review) and M3 (macOS + Safari). These remain open release gates.
3. The proposed tag `v0.1.0-rc.1` and pre-release type, unless the owner promotes the release and accepts the stated limitations.
4. Confirmation of the license holder string (`2026 ProjectGraph contributors`) and the copyright attribution.
5. What to do with the untracked takeover files. They were preserved in place.

AT14/AT23 remains **Partial**: the native journey downloaded and inspected the handoff, continuation and decision files, but did not exercise archive-before-replace or a fresh human reader on Linux.

## Next sequence

1. A person performs M1-Linux using the procedure in [docs/MANUAL_TESTS.md](docs/MANUAL_TESTS.md) and records the date, tester, OS/Firefox version, HTML hash, network observation and result.
2. A person performs M2 against `docs/evidence/AT19-2026-11-12/initial-adoption/PROJECT.proposed.md` and records accepted/rejected items, wrong or overstated claims, UI problems and result.
3. The agent records the genuine results verbatim, rechecks the frozen artifact hashes, updates the release notes and this handoff, and asks the owner to review the evidence.
4. Only after that review and explicit authorization, follow [docs/PUBLICATION_CHECKLIST.md](docs/PUBLICATION_CHECKLIST.md) to create the remote, tag `v0.1.0-rc.1` and publish the pre-release.
5. M3 remains **Not run** unless a Mac supplies native Safari evidence. AT14/AT23 remains **Partial** unless the owner supplies the missing human evidence.
6. Optionally decide whether the takeover transfer files should be archived or removed from the working tree; do not delete them without the owner's instruction.

## Do not lose

- `PROJECT.md` is the only graph authority; the editor has no autosave, no merge, no writable “verified” status and no AI/backend/CLI.
- `applyDraft` re-validates the serialized result; duplicate warnings use feature identity (ADR-023); notices are required for every bundled package (ADR-024); LF line endings are pinned for reproducible builds (ADR-025).
- Archive `HANDOFF.md` byte-identically before replacing it. The session-8 archive is at `docs/handoffs/2026-11-30-session-8-HANDOFF.md`, SHA-256 `d6dc4b60…`; earlier archives are unchanged.
- The current HTML is `dist/projectgraph.html`, 500,253 bytes, SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4`. The current ZIP is `release/ProjectGraph-v0.1.0-rc.1.zip`, 563,343 bytes, 15 files, SHA-256 `e2b32a65a6abb939b4a21284b54582b6668d5e797cc8096f56d6e5c81c2059c8`. The ZIP contains the updated README and CHANGELOG but not `docs/`.
- The skill and three templates are in the ZIP under `skill/projectgraph/`. The ZIP README's `skills/projectgraph/` link is a known documentation defect; use `skill/projectgraph/SKILL.md` or the install guide.
- The Linux native evidence is automated and headless; it does not replace M1, M2, M3 or a human visual smoke test.
- AT14/AT23 is **Partial**; macOS + Safari is **Not run**; M1 and M2 are **Not run**. Do not upgrade these labels without the stated evidence.
- No Git remote exists. Do not infer publication from the presence of a release ZIP.
- The untracked takeover files are not repository content; preserve them until the owner decides.

## Delivery state

Local artifacts: `dist/projectgraph.html` (500,253 bytes, SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4`) and `release/ProjectGraph-v0.1.0-rc.1.zip` (563,343 bytes, 15 files, SHA-256 `e2b32a65a6abb939b4a21284b54582b6668d5e797cc8096f56d6e5c81c2059c8`), with a matching `.sha256` file. Remote publication: **not performed; no remote**. Required release gates remaining: M1, M2, M3, human review of the evidence, owner decisions on license/tag/repository, and owner publication approval. Handoff author/time: DeepSeek V4.1 Flash (implementation agent), 2026-12-01T02:12Z.
