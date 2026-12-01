# Installing the ProjectGraph skill

The ProjectGraph skill is portable instruction text for the coding agent you already use. It does not start the editor, install a service, run a CLI, or require an account. The skill and its templates are included in the release bundle under `skill/projectgraph/`, and in this source repository under [`skills/projectgraph/`](../skills/projectgraph/) with templates in [`templates/`](../templates/).

Only OpenCode's global skill discovery was exercised for this release candidate (2026-11-30). The other harness paths below are conventional locations, not tested integrations. If your agent documents a different skills directory, use that instead.

## What is in the skill directory

| File | Purpose |
|---|---|
| `SKILL.md` | The Initialize / Adopt / Continue instructions and the data contract summary |
| `CONTINUATION.template.md` | Structure for the continuation narrative |
| `HANDOFF.template.md` | Structure for a session handoff |
| `DECISION.template.md` | Structure for an appended decision entry |

Copy the whole directory, not only `SKILL.md`; the templates sit next to it by design.

## Path note for the release bundle

- In the extracted ZIP the directory is **`skill/projectgraph/`** (singular).
- In this source repository it is **`skills/projectgraph/`** (plural).
- The bundle's `QUICKSTART.md` uses the correct bundle path. The bundle's `README.md` links to the source-repository path; if that link does not resolve in the extracted folder, use `skill/projectgraph/SKILL.md` or this guide.

## Choose project-local or global

| Scope | Use it when | Effect |
|---|---|---|
| Project-local | You want the instructions versioned with one repository | The agent sees the skill only in that project |
| Global | You want the skill available in every project | The agent sees the skill everywhere its harness searches global skills |

Project-local is the safer default for a team repository because it is visible in review and travels with the code.

## Project-local installation

Create the skills directory your agent searches and copy the whole `projectgraph/` directory into it:

| Harness convention | Project path |
|---|---|
| OpenCode | `.opencode/skills/projectgraph/` |
| Claude Code-compatible | `.claude/skills/projectgraph/` |
| `.agents` convention | `.agents/skills/projectgraph/` |

Example from the extracted bundle:

```sh
mkdir -p .opencode/skills
cp -R /path/to/ProjectGraph-v0.1.0-rc.1/skill/projectgraph .opencode/skills/projectgraph
```

From this source repository:

```sh
mkdir -p .opencode/skills
cp -R skills/projectgraph .opencode/skills/projectgraph
cp templates/CONTINUATION.template.md templates/HANDOFF.template.md templates/DECISION.template.md .opencode/skills/projectgraph/
```

Commit the copied directory if the project should carry the skill. Do not commit the editor's downloaded `PROJECT.md` by accident; that file belongs in `.projectgraph/`.

## Global installation

| Harness convention | Global path |
|---|---|
| OpenCode | `~/.config/opencode/skills/projectgraph/` |
| Claude Code-compatible | `~/.claude/skills/projectgraph/` |
| `.agents` convention | `~/.agents/skills/projectgraph/` |

Example:

```sh
mkdir -p ~/.config/opencode/skills
cp -R /path/to/ProjectGraph-v0.1.0-rc.1/skill/projectgraph ~/.config/opencode/skills/projectgraph
```

On Windows, replace `~` with your home directory and use PowerShell's `Copy-Item -Recurse` if you prefer.

## If your agent cannot discover skills

Give the agent the absolute path to `SKILL.md` and an explicit instruction:

```text
Read <path>/skill/projectgraph/SKILL.md and follow its Initialize / Adopt / Continue workflow for this repository. During Adopt, do not modify existing files; write only under .projectgraph/proposals/. Do not run project scripts or tests without my explicit permission.
```

The skill itself allows this fallback. Copying files does not prove the harness loaded the skill; the explicit request does.

## How to invoke the workflow

Use the situation, not a command name:

- **New or near-empty repository:** "Use the ProjectGraph skill to initialize this project. Propose a first blueprint and put it in `.projectgraph/proposals/` for my review."
- **Existing repository without `.projectgraph/`:** "Use the ProjectGraph skill to adopt this repository. Read only; do not change existing files or run scripts. Write the proposals under `.projectgraph/proposals/`."
- **Repository with `.projectgraph/PROJECT.md`:** "Use the ProjectGraph skill to continue from `.projectgraph/HANDOFF.md`. Read the approved blueprint first and do not create a second graph."

The skill decides the workflow from the repository state. Installing it does not mean the project is new, and adopting is not permission to implement proposed nodes.

## What the skill should do

- Treat `.projectgraph/PROJECT.md` as the only authoritative graph.
- During Adopt, read the repository without modifying, moving, formatting, or deleting existing files.
- Write proposals only inside `.projectgraph/proposals/`.
- Give every proposed node `scope: "proposed"`; never mark a node approved or Verified.
- Never invent evidence, reviews, commands, results, or reviewers.
- Archive `HANDOFF.md` byte-identically before replacing it; append to `DECISIONS.md` only.
- Ask you to review proposals in `projectgraph.html`; the editor never writes into your project folder.

If the agent starts implementing proposed nodes, running tests, or rewriting documentation during an adoption scan, stop it and point it back at `SKILL.md`.

## Verify the installation

1. Ask: "Which ProjectGraph workflow applies to this repository, and what will you read first?"
2. The agent should answer Initialize, Adopt, or Continue based on `.projectgraph/` and name the files it will read.
3. For Adopt, confirm it will not modify existing files or execute project commands; it should write only under `.projectgraph/proposals/`.
4. If the agent cannot find the skill, use the absolute-path instruction above.

## Templates and fallback

The three templates sit next to `SKILL.md`. If they are missing, the skill keeps the section layout of the existing file it is replacing and says so in the file. Prefer copying the whole directory so this fallback is unnecessary.

## Updating or removing the skill

- **Update:** replace the copied `projectgraph/` directory with the one from the newer ProjectGraph bundle, then review the change in Git.
- **Remove:** delete the copied `projectgraph/` directory. No service, registry entry, or background process is involved.
- **Your data:** `.projectgraph/PROJECT.md`, `CONTINUATION.md`, `HANDOFF.md`, `DECISIONS.md`, and `proposals/` are ordinary Markdown files and are not removed by uninstalling the skill.

## Related documents

- [DATA_FORMAT.md](DATA_FORMAT.md) — the authoritative data contract
- [MANUAL_TESTS.md](MANUAL_TESTS.md) — the human gates for this release
- [PUBLICATION_CHECKLIST.md](PUBLICATION_CHECKLIST.md) — what remains before publication
- [RELEASE_NOTES-v0.1.0-rc.1.md](RELEASE_NOTES-v0.1.0-rc.1.md) — public-facing status
