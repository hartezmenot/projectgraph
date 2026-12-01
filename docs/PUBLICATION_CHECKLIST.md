# GitHub publication checklist — ProjectGraph v0.1.0-rc.1

Status: **prepared 2026-12-01; NOT PUBLISHED.** The engineering verification is approved. On 2026-12-01 the owner accepted the release candidate for now and chose to keep it unpublished. M1 remains **Not run**, M2 is **Partial**, macOS + Safari remains **untested**, and publication still requires a new explicit owner decision and the other gates below.

Do not create a remote, push, tag, or GitHub release while any unchecked gate below remains. A preparation document is not a release claim.

## Frozen artifact

| Item | Value |
|---|---|
| Product code commit | `2d7416cb53f2af675e1c5ed337f121761765f93b` |
| Linux verification commit | `9ab3a4742ef8a3949f88172c2233a2c338b3b6bf` |
| Preceding handoff commit | `12d57ac8edb828c0da98cc052e2a7c2fb57dfc0a` |
| `dist/projectgraph.html` | 500,253 bytes; SHA-256 `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4` |
| `release/ProjectGraph-v0.1.0-rc.1.zip` | 563,343 bytes; 15 files; SHA-256 `e2b32a65a6abb939b4a21284b54582b6668d5e797cc8096f56d6e5c81c2059c8` |
| `release/ProjectGraph-v0.1.0-rc.1.zip.sha256` | SHA-256 `7a2969ed117a7ca90688b65c6f98e763020c8de902326a7c691ba4d3d38a6ca5` |
| Release notes draft | [RELEASE_NOTES-v0.1.0-rc.1.md](RELEASE_NOTES-v0.1.0-rc.1.md) |
| Skill install guide | [INSTALLING-THE-SKILL.md](INSTALLING-THE-SKILL.md) |
| Manual test procedures and result tables | [MANUAL_TESTS.md](MANUAL_TESTS.md) |
| Artifact audit | [`evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt`](evidence/DIRECTIVE-005-2026-12-01/artifact-audit.txt) |

The HTML and ZIP must stay byte-identical to the engineering-verified artifact. A docs-only commit does not change them. Do not run `npm run release` unless the owner approves replacing the frozen artifact and re-verifying the resulting ZIP, `SHA256SUMS.txt`, and evidence record.

## Gate 0 — owner decisions

Owner decision (2026-12-01): accept the RC for now and keep it unpublished. Publication is **not** authorized; reopening it requires a new explicit decision.

- [ ] License and copyright holder confirmed. The current `LICENSE` says “Copyright (c) 2026 ProjectGraph contributors”, which remains provisional.
- [ ] Authorized GitHub account and repository confirmed.
- [ ] Public release explicitly authorized.
- [ ] Tag name confirmed: proposed `v0.1.0-rc.1`; use `v0.1.0` only if the owner promotes the release and accepts the remaining platform limitations.
- [ ] Release type confirmed: proposed GitHub **pre-release** because macOS + Safari is untested and the manual gates are new.
- [ ] Known RC1 documentation defect accepted or fixed with owner-approved re-verification: the ZIP's `README.md` links to the source path `skills/projectgraph/SKILL.md`, but the bundle path is `skill/projectgraph/SKILL.md`.

## Gate 1 — manual acceptance evidence

Record the owner's genuine results in [MANUAL_TESTS.md](MANUAL_TESTS.md). Do not substitute automated results for a human decision.

- [ ] **M1-Linux** — physical network disconnection on Arch Linux + Firefox. Record date, tester, OS/Firefox version, HTML SHA-256, result, and Network/Console observations.
- [ ] **M1 Windows/Edge** — only if a Windows machine is used. Otherwise leave **Not run** and disclose it; do not infer a pass from the historical Edge run.
- [ ] **M2** — human review of the adoption proposal. **Partial (2026-12-01):** owner opened it, read some, applied some items, and did not complete the review. Reviewer recorded as “Owner (role only)”; counts and claim assessment were not recorded. Finish the review, or keep it Partial and disclose it.
- [ ] **M3 macOS/Safari** — either native evidence from a Mac, or **Not run** in the release notes and README. Playwright WebKit is not Safari.
- [ ] **AT14/AT23** — review the **Partial** status. Either accept it as a documented limitation or close it with human evidence for archive-before-replace and a fresh reader. Do not relabel it Pass from the automated download checks.
- [ ] Update [HANDOFF.md](../HANDOFF.md) and the release notes with the recorded results. Do not edit the historical Windows report.

Minimum evidence for any `Pass`: date, real tester, OS/browser version, HTML SHA-256, exact procedure, observed result, evidence location, and known limitations.

## Gate 2 — artifact verification

Run these against the frozen artifact:

```sh
cd /mnt/win/ProjectGraph
sha256sum dist/projectgraph.html release/ProjectGraph-v0.1.0-rc.1.zip
cd release/ProjectGraph-v0.1.0-rc.1
sha256sum -c SHA256SUMS.txt
cd ../..
unzip -t release/ProjectGraph-v0.1.0-rc.1.zip
```

- [ ] HTML hash is `12e31271…`.
- [ ] ZIP hash is `e2b32a65…`.
- [ ] `SHA256SUMS.txt` verifies for every listed file.
- [ ] `unzip -t` reports no errors.
- [ ] ZIP contains `projectgraph.html`, `README.md`, `QUICKSTART.md`, `CHANGELOG.md`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `SHA256SUMS.txt`, `example-project/`, and `skill/projectgraph/` with `SKILL.md` and all three templates.
- [ ] No `node_modules/`, `dist/`, `release/`, `.env`, credentials, takeover files, `Claude outputs/`, or personal test logs are in the ZIP.
- [ ] The ZIP's `README.md`, `QUICKSTART.md`, and `CHANGELOG.md` match the source files used to build the artifact.
- [ ] The extracted HTML opens by `file://` and makes no runtime network requests.

Useful checks:

```sh
unzip -l release/ProjectGraph-v0.1.0-rc.1.zip
unzip -l release/ProjectGraph-v0.1.0-rc.1.zip | grep 'skill/projectgraph/'
unzip -p release/ProjectGraph-v0.1.0-rc.1.zip ProjectGraph-v0.1.0-rc.1/skill/projectgraph/SKILL.md | head -5
for f in README.md CHANGELOG.md QUICKSTART.md; do
  unzip -p release/ProjectGraph-v0.1.0-rc.1.zip "ProjectGraph-v0.1.0-rc.1/$f" | sha256sum
  sha256sum "$f"
done
```

## Gate 3 — documentation accuracy

- [ ] The release notes state the actual tested environments and do not imply macOS/Safari support.
- [ ] The release notes state M1/M2/M3 exactly as recorded, not as planned or inferred.
- [ ] AT14/AT23 is labelled **Partial** with the missing evidence named.
- [ ] The install guide is accessible and the release notes contain the short install steps.
- [ ] The ZIP's skill and templates are described with the bundle path `skill/projectgraph/`, not the source path.
- [ ] No screenshots or sample data are presented as verification of real behavior.
- [ ] The license and third-party notices are present and accurate.
- [ ] The README and release notes do not promise features deferred from v0.1.

## Gate 4 — tag preparation

Do not create the tag until Gates 0–3 are complete and the owner authorizes publication. The tag must point at the final reviewed commit that contains the owner's recorded results and the final docs, not at an earlier preparation commit.

```sh
# Review the final commit first.
git log -1 --format='%H %s'
git status --short

# Proposed tag name; adjust only with owner approval.
git tag -a v0.1.0-rc.1 -m "ProjectGraph v0.1.0-rc.1" <reviewed-commit>
git show --stat --oneline v0.1.0-rc.1
```

- [ ] Final reviewed commit identified and recorded in the handoff.
- [ ] Working tree clean except the five documented takeover files.
- [ ] `v0.1.0-rc.1` does not already exist locally or remotely.
- [ ] Annotated tag points at the reviewed commit.
- [ ] No force, move, or overwrite of an existing tag.

## Gate 5 — publish only after explicit authorization

```sh
# Only after the owner authorizes the account, repository, tag, and release.
git remote add origin <authorized-repository-url>
git push -u origin main
git push origin v0.1.0-rc.1

gh release create v0.1.0-rc.1 \
  release/ProjectGraph-v0.1.0-rc.1.zip \
  release/ProjectGraph-v0.1.0-rc.1.zip.sha256 \
  --title "ProjectGraph v0.1.0-rc.1" \
  --notes-file docs/RELEASE_NOTES-v0.1.0-rc.1.md \
  --prerelease
```

If `gh` is unavailable, create the release in the GitHub UI with the same tag, title, notes, ZIP, and `.sha256` attachment.

- [ ] The remote is the owner-authorized repository, not a placeholder.
- [ ] The pushed commit is the tagged commit.
- [ ] The release is marked pre-release unless the owner explicitly decides otherwise.
- [ ] The ZIP and `.sha256` are attached; the notes are the reviewed file.
- [ ] The published asset is downloaded again and its SHA-256 matches `e2b32a65…`.
- [ ] `SHA256SUMS.txt` inside the downloaded ZIP verifies.
- [ ] The release URL, tag, commit, and asset hash are recorded in `HANDOFF.md`.

## Post-publication

- [ ] Do not rewrite history, move the tag, or replace the asset silently.
- [ ] If a defect is found, publish a new version with its own checksum and notes; keep this record.
- [ ] Keep `docs/evidence/` and the manual result tables unchanged after publication.
- [ ] Update `HANDOFF.md` with the published URL and any remaining limitations.

## Audit findings — 2026-12-01

| Check | Result |
|---|---|
| Skill included in ZIP | **Yes** — `skill/projectgraph/SKILL.md`, SHA-256 `2cb27a8e…` |
| Templates included in ZIP | **Yes** — `CONTINUATION`, `HANDOFF`, `DECISION`; hashes match `templates/` |
| `QUICKSTART.md` bundle path | **Correct** — `skill/projectgraph/SKILL.md` |
| ZIP `README.md` skill path | **Defect** — links to source path `skills/projectgraph/SKILL.md`, absent in the ZIP |
| Per-harness installation instructions in ZIP | **Not included** — added to this repository at [INSTALLING-THE-SKILL.md](INSTALLING-THE-SKILL.md); release notes include a short version |
| OpenCode global install | **Verified 2026-11-30** — `~/.config/opencode/skills/projectgraph/`; not part of the ZIP |
| M1 physical offline | **Not run** — no physical disconnection performed |
| M2 human adoption review | **Partial** — owner opened, read some, applied some items on 2026-12-01; not completed, no final approval |
| AT14/AT23 | **Partial** — handoff/continuation/decision downloads exercised; archive-before-replace and a fresh human reader not exercised on Linux |
| macOS + Safari | **Not run** — no Mac available; Playwright WebKit does not count |
| Takeover files | **Untouched** — five untracked items remain outside the release artifact |
| Remote / tag / release | **None** — no publication performed |

## Stop conditions

Stop and report if any of these occurs:

- The ZIP or HTML hash no longer matches the approved artifact.
- A manual result is missing, ambiguous, or appears to have been written by an agent rather than the person.
- A document would claim macOS/Safari, M1, M2, or a full AT14/AT23 pass without the stated evidence.
- The owner has not authorized the repository, tag, or publication.
- Publishing would require rewriting history or replacing an existing tag.

Current exact next action: **none for the product; the owner accepted the RC for now and no publication is authorized.** If publication is reopened later, finish M2 and perform M1-Linux, record the results in [MANUAL_TESTS.md](MANUAL_TESTS.md), re-check the frozen hashes, and then review this checklist again. No tag or remote exists.
