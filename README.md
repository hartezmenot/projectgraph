# ProjectGraph

**A visual project blueprint that survives changing agents, sessions, and plans.**

ProjectGraph keeps requirements, feature relationships, verification records, and handoffs in portable Markdown, and gives you an offline graph editor (`projectgraph.html`) to review and change them. It works for new projects and for **existing repositories** adopted through the ProjectGraph skill and the coding agent you already use.

> **Current status: release candidate 1 (0.1.0-rc.1), not published.**
> Automated checks passed on Windows 11 + Microsoft Edge 157 (historical) and on Arch Linux + native Firefox 161: typecheck, 78 unit tests, the single-file build, and 8 Playwright journeys per browser engine. On Arch Linux the release HTML was also driven through the installed Firefox via WebDriver from a `file://` path containing spaces and non-ASCII characters: create → two nodes → drag → review/apply → download → fresh-session reimport (byte-identical), plus proposal review and handoff/continuation/decision downloads.
> macOS + Safari is **untested**. A physical network-disconnection test and a human review of an adoption proposal have **not** been performed yet ([docs/MANUAL_TESTS.md](docs/MANUAL_TESTS.md)). Verification records: [Windows RC1](docs/RC1_VERIFICATION.md) and [Arch Linux](docs/VERIFICATION-2026-11-30-linux.md). (`docs/` links refer to the source repository, not the release zip.)

## How it is meant to work

1. Open `projectgraph.html` in a desktop browser. No server, account, or network is needed.
2. Create a project, import `.projectgraph/PROJECT.md`, or **Review proposal** to adopt an existing repository.
3. Add groups, features and tasks; connect `contains`, `depends_on`, and `related` relations; move nodes; record criteria.
4. Every edit is a draft. **Review changes** shows a semantic old/new diff; you apply it with your name and a reason.
5. **Download PROJECT.md** and put it back in `.projectgraph/` yourself. The editor never writes into your project folder and does not autosave in the browser.

Green means **Verified — human reviewed**: current evidence for every criterion at the recorded `sourceRef`, a human review citing that evidence, workflow `needs_review`, approved scope, and verified prerequisites. ProjectGraph never runs your tests or reads your code. Discovery metadata such as "implementation: present" never turns anything green.

## Project memory

```text
your-project/
  .projectgraph/
    PROJECT.md          # authoritative graph data + narrative
    CONTINUATION.md     # architecture, findings, uncertainties, continuation rules
    HANDOFF.md          # latest activity, blockers, next action
    DECISIONS.md        # approved decisions (append-only)
    proposals/          # agent-written candidates awaiting your review
    handoffs/           # archived earlier handoffs
```

See the [data format](docs/DATA_FORMAT.md), [schema](schemas/projectgraph-v1.schema.json), and [sample project](examples/sample-project/.projectgraph/PROJECT.md).

## Existing projects: Initialize, Adopt, Continue

Give your coding agent [skills/projectgraph/SKILL.md](skills/projectgraph/SKILL.md). It decides between:

- **Initialize** — new project; proposes a first blueprint.
- **Adopt** — existing repository; reads it without modifying or executing anything, then writes `proposals/PROJECT.proposed.md` and `proposals/CONTINUATION.proposed.md`, classifying each feature as documented, observed, inferred, undocumented, missing, or planned, with confidence and evidence.
- **Continue** — `.projectgraph/` already exists; loads the approved blueprint, continuation, and latest handoff and resumes.

You review the proposal in the editor item by item. Conflicts (changes to approved work, scope promotions, omissions, older-revision proposals, possible duplicates) are pre-deselected; agent-written review records are rejected.

## Development

Requirements: Node.js 20, 22 or ≥ 24 and npm (required by Vitest 4 and Playwright 1.65). Tested with Node.js 24.16.0 and npm 11.13.0 on Windows 11, and Node.js 26.13.1 and npm 12.2.3 on Arch Linux; other versions untested. `package-lock.json` pins the dependency tree and `.gitattributes` pins LF line endings, so a fresh clone builds a byte-identical `projectgraph.html`.

```sh
npm ci                      # install exactly the locked dependencies
npm run check               # typecheck + unit tests + build → dist/projectgraph.html (+ offline/license checks)
npx playwright install chromium firefox
npm run test:e2e            # browser tests against dist/projectgraph.html via file:// (Chromium)
PG_BROWSERS=firefox npm run test:e2e  # Playwright's Firefox engine (not installed Firefox)
PG_BROWSERS=msedge npm run test:e2e   # use locally installed Edge instead (Windows/macOS)
npm run release             # release/ProjectGraph-v<version>/ + zip + SHA-256 sums
npm run notices             # regenerate THIRD_PARTY_NOTICES.md after changing runtime dependencies
```

On Windows PowerShell set the variable with `$env:PG_BROWSERS='msedge'; npm run test:e2e`.

## Limitations (by design in v0.1)

No AI chat, accounts, MCP, CLI, server, file watching, autosave, merge of concurrent edits, auto-layout, animation, or mobile layout. `sourceRef` is updated manually. Review identities are recorded names, not authenticated. Supported bound: 200 nodes, 400 relations, 2 MiB per file.

## Contributing and licensing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md). ProjectGraph is released under the [MIT License](LICENSE) (copyright holder "2026 ProjectGraph contributors", provisional until the owner confirms it). The bundled third-party packages and their licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md); the same text is embedded in `projectgraph.html`.
