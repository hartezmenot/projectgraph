# ProjectGraph

**A visual project blueprint that survives changing agents, sessions, and plans.**

ProjectGraph keeps requirements, feature relationships, verification records, and handoffs in portable Markdown, and gives you an offline graph editor (`projectgraph.html`) to review and change them. It works for new projects and for **existing repositories** adopted through the ProjectGraph skill and the coding agent you already use. The skill format is portable across coding agents that can read local files and run Node — **OpenCode, Claude Code, Claude, Codex (ChatGPT's coding agent), and similar** all follow the same `SKILL.md`; the editor itself needs no agent at all.

<div align="center">
  <img src="docs/images/agent-workflow-storyboard.svg" alt="Animated storyboard: agent CLI fullscreen, its tile slides right as the ProjectGraph graph opens left, a cursor ticks Option A, clicks Approve, types the note start Settings first and sends, the right terminal shows the approval-wait shell, then processing resumes zoomed into the current node and the loop repeats" width="960">
</div>

The top row is the sequence — prompt → graph opens left → approve + note → back to the agent with the tile still open. The bottom half is what then stays on your screen **side by side** (shown full-size again below): left, ProjectGraph in graph mode; right, your agent's CLI in text mode — **the same work in two views**, node highlighted on the left matching the line highlighted on the right, approval as the bridge, graph zooming to wherever the agent currently is. The bottom scene cycles every 4 seconds through the work phases — blue **running** → violet **smoke test** → blue **next running** → red **error** → green **fixed/pass** → **ALL DONE — smoke pass**, then repeats — so a glance shows which phase the agent is in right now.

<div align="center">
  <img src="docs/images/agent-projectgraph-loop.svg" alt="Full-size split-screen: ProjectGraph graph mode on the left with Login highlighted in-progress and zoomed, Logout blocked, Backup planned, Add profile proposed; agent CLI text mode on the right with the same implementing step highlighted; the scene cycles running, smoke test, next running, error, green, all done" width="960">
</div>

*The same split-screen at full size — this second SVG is the live side-by-side view itself, cycling running → smoke test → next running → error → green → ALL DONE every 4 seconds.*

> **Status:** source public, no GitHub Release yet · macOS/Safari untested · details in [HANDOFF.md](HANDOFF.md).

## What it is — and what it is not

| ProjectGraph **is** | ProjectGraph **is not** |
|---|---|
| A human-gated blueprint: brainstorm options **in the graph**, approve scope, then let the agent build | A task board that auto-marks work done |
| Portable Markdown memory (`.projectgraph/`) that outlives any agent, session, or model | A database, server, account system, or chat product |
| A truth ledger: **Verified** means evidence + your review, never "code exists" | A test runner — it never executes your code or tests |
| A side-by-side window while the agent works: live activity, touched files, drift warnings | An enforced lock — it surfaces drift honestly, it cannot police your filesystem |

**Green means Verified — human reviewed:** current passing evidence for every criterion at the recorded `sourceRef`, a human review citing that evidence, workflow `needs_review`, approved scope, and verified prerequisites. Discovery metadata such as "implementation: present" never turns anything green.

## Install the skill in 30 seconds

You don't set anything up by hand. **Send this GitHub link to your coding agent and ask it to install, then restart your agent session:**

```text
Install the ProjectGraph skill from https://github.com/hartezmenot/projectgraph into this project for my coding agent, then tell me to restart the session.
Copy skills/projectgraph/* (SKILL.md, check-project.mjs, make-openable.mjs, open-opener.mjs, wait-approval.mjs, commands/, *.template.md) and this repo's templates into my harness's skill location — OpenCode: .opencode/skills/projectgraph/ (commands to .opencode/commands/), Claude Code: .claude/skills/projectgraph/ (commands to .claude/commands/), global: ~/.config/opencode/skills/ or ~/.claude/skills/. Verify with node --check on the scripts, don't modify project code, and report the installed paths.
```

Then **restart your agent session** so it discovers the skill. **Already have an existing project?** Just run **`/projectgraph-adopt`** (or ask the agent to adopt it): it scans read-only and leaves a proposed blueprint in your waiting tray. New idea instead? `/projectgraph-brainstorm` — no chat prompt needed, it opens the editor note for you.

## Screenshots

The sample project through the real editor (no mockups — these are captures of the shipped UI):

<img src="docs/images/workspace.png" alt="Sample project graph: Settings group with Login, Logout, Backup settings, and a greyed dotted Proposed node; the agent activity bar shows the agent implementing Login and the files it touched" width="100%">

*Live agent activity on top (“implementing Login — touched `src/auth/login.ts`”), graph below. Proposed nodes are greyed/dotted while awaiting your approval; groups derive their status from their children and can never hide missing work.*

<img src="docs/images/screen-preview.png" alt="Interactive screen preview dialog showing a sample settings screen with Login, Logout, Change directory, and Backup tabs, panels, an input, and buttons, each with a live status dot" width="100%">

*Screens can be previewed before they exist: agent-authored lite mocks (tabs/panels/buttons mapped to feature nodes) render as clickable SVG. Click a part to pick its node, then steer it via Ask-the-agent — with live status dots during implementation.*

<img src="docs/images/proposal-review.png" alt="Proposal review dialog in the waiting tray: Proposal 1 of 2 flags a title change to approved scope as a conflict, showing current and proposed values side by side, with Add selected to draft, Reject proposal, and Later — keep waiting actions" width="100%">

*Agents propose; you dispose. Each proposal item is selectable, conflicts (changes to approved work, scope promotions, omissions, duplicates) are pre-flagged, and nothing applies until Review & Apply.*

<img src="docs/images/options.png" alt="Choose an option dialog over the live-monitoring proposal graph: Option A tab ticked with an I like this option checkbox, a notes field reading I like the phone snapshot part, and Approve ticked options (1) and Approve all buttons; an amber banner above reads 2 options to choose" width="100%">

*Picking is made for humans: tick the option you like, add a note (“start with Settings first” goes in the very next step), one-click approve — or Approve all to add every option. Your note is saved into the graph with the approval.*

<img src="docs/images/waiting-tray.png" alt="Workspace with an amber waiting banner: 2 proposals waiting for your review, with a Review next proposal button, above the sample graph" width="100%">

*Waiting needs no export: proposals are durable files in `proposals/`, the tray is the alarm. Reject is session-only (file untouched); Later keeps it waiting.*

## How the loop works

1. **You send a request** to your coding agent (`/projectgraph-brainstorm …`, or plain words).
2. **The agent brainstorms in the graph first** — settling real forks as **Option A/B groups** with tradeoffs, draft criteria, dependencies, and open questions — and writes a proposal. No code yet.
3. **You review and approve scope** in the editor (pick an option by approving its group; bulk-approve exists for adopted graphs). Approval is only for brainstorming/scope — and **graph-only until accepted**. Picking an option opens a short **note step** (“start with Settings first…”) that is saved into the graph with your approval. The agent is meanwhile blocked in a background `wait-approval.mjs` shell; your Apply (marker file + downloaded revision) wakes it with the decision and your note printed, no polling by hand. Invoking `/projectgraph-brainstorm` with empty arguments needs no chat prompt at all: the agent opens the editor and waits for your **Brainstorm note…** instead.
4. **The agent implements approved scope** while ProjectGraph watches from the side: its live activity feed shows the current node, step, and touched files; the checker flags touched files outside approved `sourcePaths` as **drift**. Bug fixes and routine work inside approved scope need no new approval round.
5. **Evidence returns for your review.** Only evidence + your human review turns a node green — agents can record evidence they actually produced, never reviews or approvals.

## Quick start (fastest path)

Ask your coding agent to make an *openable copy* — it opens it for you side-by-side (`open-opener.mjs` launches your default browser on Windows/macOS/Linux; with no GUI it tells you the exact path instead) — the project is already open:

```sh
node check-project.mjs --project .projectgraph/PROJECT.md   # catches duplicate IDs, missing sourcePaths, stale sourceRef/opener first
node make-openable.mjs --project .projectgraph/PROJECT.md --out projectgraph-open.html
```

(`check-project.mjs` and `make-openable.mjs` sit beside the skill and in `scripts/`. The generator embeds the current PROJECT.md — plus an agent-activity snapshot when one exists — into a stock editor copy and stamps it with generation time/revision/sourceRef. The copy is a snapshot: regenerate after PROJECT.md changes; it is never the authority.)

Or open the stock editor yourself: drag and drop your project folder (or its `.projectgraph` folder), a `PROJECT.md`, or proposal files onto the page — or use **Open a project folder…** — and the editor finds the right file itself. In Firefox, dragging the folder is the reliable path (its folder chooser greys out *Upload* unless the folder row itself is selected); a single explicitly opened `.md` is judged by validation, not filename. When a folder is opened with the directory picker (Chromium/Edge), the editor also watches `proposals/` and trays new arrivals automatically.

Editor essentials:

- **Drafts, always:** every edit is a draft until **Review changes** → name + reason → **Apply** (or **Apply & download** in one click — after approval or bulk approval, Review opens by itself). The header pill alarms until you Download; closing a tab with unexported work warns first.
- **Click a node → ask the agent:** the inspector's Ask-the-agent box (quick chips: “Wire this to:”, “Don't recreate existing — connect to:”) saves an agent-request file the agent picks up on its next check and answers *graph-first*. Ctrl+C / Copy node for chat remains the fallback.
- **Screens…** previews agent-authored screen mocks (see screenshot); clicking a group shows its lite child map in the inspector.

## Commands for your agent

Install the skill where your harness discovers it — OpenCode: `<project>/.opencode/skills/projectgraph/` or `~/.config/opencode/skills/projectgraph/`; Claude Code: the analogous `.claude/skills/projectgraph/` — optionally with the bundled `commands/` copied to `.opencode/commands/` (or `.claude/commands/`). The same names work as plain phrases without installation:

| Command | When | What happens |
|---|---|---|
| `/projectgraph-adopt` | Existing repo, no blueprint yet | Read-only scan → proposed blueprint + continuation for your review |
| `/projectgraph-brainstorm` | New idea / major feature | Options settled in the graph first; implementation only after you approve scope |
| `/projectgraph-check` | Already adopted | Checker report + refreshed opener, read-only |
| `/projectgraph-continue` | Resuming work | Load blueprint + handoff, verify against the tree, process agent-requests, then bounded approved work with live activity updates |

## Project memory

```text
your-project/
  .projectgraph/
    PROJECT.md          # authoritative graph data + narrative
    CONTINUATION.md     # architecture, findings, uncertainties, continuation rules
    HANDOFF.md          # latest activity, blockers, next action
    DECISIONS.md        # approved decisions (append-only)
    proposals/          # agent-written candidates awaiting your review (+ agent-requests/, agent-activity.md)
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

**Fast setup (human or coding agent — one command, any working directory):**

```sh
node scripts/setup.mjs          # npm ci + build; add --e2e to also download Playwright Chromium
```

`setup.mjs` probes whether the filesystem can create the symlinks npm needs (NTFS mounts such as `/mnt/win` cannot, and a `node_modules` created on another OS breaks the same way). Where symlinks are impossible it builds in a temp copy on a native filesystem and copies the single-file `dist/projectgraph.html` back — so the agent prepares the editor itself instead of asking you to run npm commands in the right folder. End users opening the HTML need none of this.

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

No AI chat, accounts, MCP, CLI, or server — the agent bridge is files (proposals, agent-requests, activity) plus your existing agent chat. No merge of concurrent edits, auto-layout, animation in the editor, or mobile layout. The only filesystem watching is `proposals/` polling when a folder was opened with the directory picker (Chromium/Edge); opener copies are snapshots and say so. `sourceRef` is updated manually. Review identities are recorded names, not authenticated. An openable copy goes stale when PROJECT.md changes on disk — regenerate it rather than trusting it. Supported bound: 200 nodes, 400 relations, 2 MiB per file.

## Contributing and licensing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md). ProjectGraph is released under the [MIT License](LICENSE) (copyright holder "2026 ProjectGraph contributors", provisional until the owner confirms it). The bundled third-party packages and their licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md); the same text is embedded in `projectgraph.html`.
