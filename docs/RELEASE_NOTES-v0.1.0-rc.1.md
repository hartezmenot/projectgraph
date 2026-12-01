# ProjectGraph v0.1.0-rc.1 — beta release notes (draft)

> **Draft status — not published.** This file is prepared for the owner's publication decision. On 2026-12-01 the owner accepted the release candidate for now and chose to keep it unpublished. M1 physical offline testing is **Not run**; the M2 human adoption review is **Partial** (opened, read some, applied some items, not completed); macOS + Safari is **untested**. Do not publish without a new owner decision, and do not claim a gate passed unless the recorded row contains the owner's date, tester, and artifact hash.

ProjectGraph is a visual project blueprint that survives changing agents, sessions, and plans. It keeps requirements, feature relationships, verification records, and handoffs in portable Markdown, and gives you an offline graph editor in a single `projectgraph.html` file. No server, account, database, or network connection is required.

## Download and open

1. Download `ProjectGraph-v0.1.0-rc.1.zip` and `ProjectGraph-v0.1.0-rc.1.zip.sha256`.
2. Verify the download:
   - Linux/macOS: `sha256sum ProjectGraph-v0.1.0-rc.1.zip`
   - Windows: `certutil -hashfile ProjectGraph-v0.1.0-rc.1.zip SHA256`
   - Compare with `e2b32a65a6abb939b4a21284b54582b6668d5e797cc8096f56d6e5c81c2059c8`.
3. Extract the ZIP and open `projectgraph.html` by double-clicking it (or File → Open in your browser).
4. Choose **Create project**, **Import PROJECT.md**, **Review proposal**, or **Load sample**.

The sample project is illustrative planning data. It is not evidence that any feature is implemented or verified.

## What works in this beta

- One offline, single-file editor designed for Windows, macOS, and Linux. Only Windows 11 + Edge 157 (historical automated) and Arch Linux + native Firefox 161 (automated) were tested; macOS + Safari is untested.
- Create a project; add groups, features, and tasks; edit criteria; connect `contains`, `depends_on`, and `related` relations; drag nodes.
- Draft → **Review changes** semantic diff → apply with your name and a reason. Nothing is applied silently.
- Import and export `.projectgraph/PROJECT.md`; a fresh session can reimport the downloaded file without losing graph details.
- **Review proposal** for agent-written adoption proposals, with item selection, conflict flags, duplicate detection, and no automatic overwrite.
- Download `HANDOFF.md`, a continuation snapshot, and append-shaped decision entries.
- Human-review status: **Verified — human reviewed** is derived only from current evidence plus a human review. Discovery metadata such as “implementation: present” never turns a node green.
- Bounded editing: 200 nodes, 400 relations, 2 MiB per file.

## Using the ProjectGraph skill with your coding agent

The bundle includes the portable skill and its templates:

```text
skill/projectgraph/
  SKILL.md
  CONTINUATION.template.md
  HANDOFF.template.md
  DECISION.template.md
```

Copy the whole `skill/projectgraph/` directory into the skills directory your agent uses, or give the agent the path to `SKILL.md`. Common conventions:

| Scope | OpenCode | Claude Code-compatible | `.agents` convention |
|---|---|---|---|
| Project | `.opencode/skills/projectgraph/` | `.claude/skills/projectgraph/` | `.agents/skills/projectgraph/` |
| Global | `~/.config/opencode/skills/projectgraph/` | `~/.claude/skills/projectgraph/` | `~/.agents/skills/projectgraph/` |

Only OpenCode's global discovery was exercised for this candidate; the other paths are conventional, not tested integrations. If your agent does not discover skills, ask it to read `SKILL.md` directly.

Then ask it to **initialize** a new project, **adopt** an existing repository (read-only; proposals only under `.projectgraph/proposals/`), or **continue** from `.projectgraph/HANDOFF.md`. The full guide is [docs/INSTALLING-THE-SKILL.md](INSTALLING-THE-SKILL.md) in the source repository.

Inside the extracted bundle the skill path is `skill/projectgraph/` (singular). The bundle's `README.md` links to the source-repository path `skills/projectgraph/`; use the `skill/` path or the guide if that link does not resolve offline.

## Verification status

| Area | Status | Evidence |
|---|---|---|
| Typecheck and build | **Pass** | Clean build; HTML 500,253 bytes, SHA-256 `12e31271…` |
| Unit tests | **Pass** | 78/78 |
| Playwright Firefox engine | **Pass** | 8/8 journeys |
| Playwright Chromium | **Pass** | 8/8 journeys |
| Windows 11 + Edge 157 | **Pass (historical automated)** | `docs/RC1_VERIFICATION.md` |
| Arch Linux + native Firefox 161 | **Pass (automated, headless)** | 15/15 core `file://` journey + 15/15 proposal/handoff journey |
| Clean-clone reproduction | **Pass** | Fresh clone of the verification commit reproduced the same HTML hash |
| M1 physical network disconnection | **Not run** | [MANUAL_TESTS.md](MANUAL_TESTS.md) |
| M2 human adoption review | **Partial** | Owner opened, read some, applied some items on 2026-12-01; not completed; counts and claims not recorded |
| M3 macOS + Safari | **Not run** | No Mac available; Playwright WebKit is not Safari |
| AT14 handoff continuity | **Partial** | Download inspected; fresh human reader not exercised on Linux |
| AT23 history-preserving handoff/decisions | **Partial** | Downloads inspected; archive-before-replace and decision append path not exercised end-to-end on Linux |

The native Linux evidence is installed Firefox driven through geckodriver, not Playwright's engine. It is automated and headless; it is not a human visual smoke test. Firefox/geckodriver did not expose the browser-log API, so console-error coverage comes from Playwright. On 2026-12-01 the owner began the M2 review, applied some items, and did not complete it; the release candidate was accepted for now without a final M2 approval.

## Tested environments

| Environment | Browser | What was run |
|---|---|---|
| Windows 11 Pro 10.0.26200 | Microsoft Edge 157.0.4341.46 | Historical RC1 automated suite |
| Arch Linux rolling, kernel 7.3.6 | Mozilla Firefox 161.0 (installed) | Automated native `file://` journeys, including a path with a space and `ü` |
| Arch Linux rolling, kernel 7.3.6 | Playwright Firefox and Chromium | 8/8 journeys per engine |
| macOS | Safari | **Not run** |

Node.js 24.16.0/npm 11.13.0 on Windows and Node.js 26.13.1/npm 12.2.3 on Arch Linux were used for the automated builds. Other versions are untested.

## Known limitations (by design in v0.1)

- No AI chat, accounts, MCP, CLI, server, file watching, autosave, merge of concurrent edits, auto-layout, animation, or mobile layout.
- The editor never writes into your project folder; you download `PROJECT.md` and put it in `.projectgraph/` yourself.
- `sourceRef` is updated manually. Review identities are recorded names, not authenticated.
- The graph is bounded to 200 nodes, 400 relations, and 2 MiB per file.
- macOS + Safari has not been tested. Do not treat the macOS/WebKit compatibility of the toolchain as a Safari pass.
- Physical network disconnection (M1) is **Not run**; the human adoption review (M2) is **Partial**. The automated offline and native evidence is not a substitute for either gate.
- Owner usability feedback (2026-12-01): the UI felt hard to use. This is recorded as feedback, not a defect fix or a verification result.
- AT14/AT23 remain partial as described above.
- The license holder string “2026 ProjectGraph contributors” is provisional until the owner confirms it.

## Artifact integrity

| File | Size | SHA-256 |
|---|---|---|
| `projectgraph.html` | 500,253 bytes | `12e31271498f9b3d97c0267e0c1cf7d2ad93375fe8a5af71e9671400022e21e4` |
| `ProjectGraph-v0.1.0-rc.1.zip` | 563,343 bytes | `e2b32a65a6abb939b4a21284b54582b6668d5e797cc8096f56d6e5c81c2059c8` |

The ZIP contains 15 files, and its `SHA256SUMS.txt` covers the other 14. Product code is at commit `2d7416c`; the Linux verification record is at commit `9ab3a47`. The release tag has not been created.

## Project memory layout

```text
your-project/
  .projectgraph/
    PROJECT.md          # authoritative graph data + narrative
    CONTINUATION.md     # architecture, findings, uncertainties
    HANDOFF.md          # latest activity, blockers, next action
    DECISIONS.md        # approved decisions (append-only)
    proposals/          # agent-written candidates awaiting review
    handoffs/           # archived earlier handoffs
```

See the [data format](DATA_FORMAT.md), [schema](../schemas/projectgraph-v1.schema.json), and the bundled `example-project/`.

## License

MIT. See `LICENSE` and `THIRD_PARTY_NOTICES.md` in the bundle. The copyright holder string is provisional pending owner confirmation.

## Before this draft is published

- [ ] Owner reopens the publication decision. The current decision (2026-12-01) is to accept the RC for now and keep it unpublished.
- [ ] M1-Linux result recorded (or explicitly left Not run and disclosed).
- [ ] M2 review completed and recorded (currently **Partial**: opened, read some, applied some items).
- [ ] M3 macOS/Safari left Not run and disclosed, or closed with native evidence.
- [ ] AT14/AT23 status matches the evidence.
- [ ] Owner confirms the license holder, repository, tag, release type, and publication authorization.
- [ ] ZIP and HTML hashes re-checked against the frozen artifact.
- [ ] `docs/PUBLICATION_CHECKLIST.md` completed.
