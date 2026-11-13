# ProjectGraph v0.1 — implementation pack

Specification edition: 1.0 · Prepared: 2026-11-12 · Product target: v0.1.0

This is a complete implementation specification and handoff, not a delivered application. The app, its test results, and its release binaries do not exist in this pack. Claude Opus 5.5 Medium is the user's requested implementation agent; that label is a preference, not a claim about availability or a configuration flag.

## Start in five steps

1. Extract this pack into the intended repository. If the repository already has instructions or files, merge deliberately; do not overwrite existing work.
2. Open [README.md](README.md), [AGENTS.md](AGENTS.md), and the [initial handoff](HANDOFF.md).
3. Give the implementation agent [MASTER_IMPLEMENTATION_PROMPT.md](MASTER_IMPLEMENTATION_PROMPT.md). The prompt delegates building and testing, not publishing to a remote account.
4. Have it complete M0 first: prove an offline editable graph can be distributed as one HTML file. Then follow the [roadmap](docs/ROADMAP.md) through the acceptance gates.
5. Review real evidence and the [release checklist](docs/RELEASE.md) before publishing v0.1.0. No all-green sample, claimed test pass, or screenshot alone counts as acceptance.

## Update 2026-11-12: START_HERE2 reconciled

[START_HERE2.md](START_HERE2.md) (existing-project adoption) is reconciled with this pack by the owner's supervisor decision, recorded as ADR-016–ADR-022 in [DECISIONS.md](docs/DECISIONS.md) and explained in [RECONCILIATION.md](docs/RECONCILIATION.md). Where START_HERE2 says `projectgraph adopt`, read "the skill's Adopt workflow run by your coding agent" — there is no CLI. Application source now exists in `src/`; its actual build/test state is in [HANDOFF.md](HANDOFF.md).

## The central product decision

ProjectGraph v0.1 is a browser-based editor for a portable Markdown project blueprint. A human imports a file, edits a graph, reviews changes, applies them, downloads updated Markdown, and manually puts it back in the project folder. AI assistance is optional and happens in the user's existing tool. There is no mandatory backend, account, API, subscription, or harness integration.

The planned release artifact is `projectgraph.html`, with its code and styles embedded. Linux, macOS, and Windows users open it in a tested desktop browser. Exported Markdown, not browser storage, is durable memory. This distribution is a release requirement to prove, not an assertion that every ordinary Vite build runs under `file://`.

## Reading map

| Need | Canonical document |
|---|---|
| What to build and exclude | [Product specification](docs/PRODUCT_SPEC.md) |
| Modules, build, portability | [Architecture](docs/ARCHITECTURE.md) |
| Exact file and data contract | [Data format](docs/DATA_FORMAT.md), [JSON Schema](schemas/projectgraph-v1.schema.json) |
| Status meaning and change review | [Verification and workflow](docs/WORKFLOW_VERIFICATION.md) |
| Screens, interactions, errors | [UX specification](docs/UX_SPEC.md) |
| Milestones and evidence gates | [Roadmap](docs/ROADMAP.md), [acceptance tests](docs/ACCEPTANCE_TESTS.md) |
| Why these choices were made | [Decisions](docs/DECISIONS.md), [reconciliation](docs/RECONCILIATION.md) |
| Work across agent sessions | [Handoff template](templates/HANDOFF.template.md), [initial handoff](HANDOFF.md) |
| Optional reusable agent guidance | [ProjectGraph skill](skills/projectgraph/SKILL.md) |
| A valid project file | [Example PROJECT.md](examples/sample-project/.projectgraph/PROJECT.md) |
| Publication and future versions | [Release scope](docs/RELEASE.md), [changelog](CHANGELOG.md) |

The implementation agent may change file organization and private code details if behavior stays within the contract. It may not silently remove requirements or add deferred product features. A live human instruction supersedes this pack; record the resulting change in the handoff and decisions.
