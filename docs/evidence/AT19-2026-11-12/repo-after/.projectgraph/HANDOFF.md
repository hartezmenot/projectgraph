# Handoff — Notes CLI / continuation + re-adoption 2026-11-12

## Resume first

- Project ID and name: `notes-cli`, Notes CLI.
- ProjectGraph schema/revision/sourceRef: schema 1, revision 2, sourceRef `b7f1e3d9e04e9155ba6ba136c4c5fe1a3107aadc`.
- Current task and approved node IDs: re-adoption refresh applied (revision 2). Approved: notes-add, notes-list, notes-delete, json-store. No implementation task is in progress.
- Next action: owner decides on `notes-export` (README documents it; code lacks it), then pick `store-tests` once it is approved.
- Stop/decision condition: notes-export (implement vs. remove from README) is an owner decision.

## Repository and environment

- Branch / commit or retained snapshot: `master` at `3f04fc4` (adoption commit). sourceRef `b7f1e3d` still describes the code: commits since then touched only `.projectgraph/`.
- Working tree changes, including untracked files: only `.projectgraph/` added; no source file changed (SHA-256 of all 7 tracked files matched the baseline).
- Runtime, OS and browser versions relevant to work: Windows 11 Pro 10.0.26200; review done in Microsoft Edge 157.0.4341.46 with `projectgraph.html` opened from disk, network emulated offline.
- Memory file location and whether latest export was retained: `.projectgraph/PROJECT.md`, the downloaded revision 1 export.
- State discrepancy between code, graph and prior handoff: README documents `export`, code lacks it (node notes-export, discovery missing); `search` exists but is undocumented (notes-search).

## Approved objective and guardrails

Adopt the existing repository read-only into ProjectGraph. Keep the CLI dependency-free; do not change the storage format without a migration (AGENTS.md). Proposed nodes are not authorization to implement.

## Completed and incomplete work

| Item / node / acceptance ID | Actual change | State | Files / evidence |
|---|---|---|---|
| Adoption proposal | Written by the agent from read-only inspection | Done | .projectgraph/proposals/PROJECT.proposed.md, CONTINUATION.proposed.md |
| Baseline review | All 29 items accepted incl. sourceRef; 4 nodes approved | Done (scripted reviewer) | .projectgraph/PROJECT.md revision 1 |
| CONTINUATION.md | Approved copy of the proposal | Done (scripted reviewer) | .projectgraph/CONTINUATION.md |
| Re-adoption | Reused all 12 IDs; proposed task delete-input-validation (+2 relations) and a new criterion on approved notes-delete | Task accepted; criterion change flagged as conflict and NOT accepted | .projectgraph/PROJECT.md revision 2, proposals/PROJECT.proposed.md |

## Tests and verification

| Test / criterion | Command or procedure | Result | Source snapshot / environment | Retained evidence |
|---|---|---|---|---|
| Repository tests | `npm test` | Not run (not authorized during discovery) | b7f1e3d | None |

No evidence or review records exist; no node is Verified. Nobody has reviewed implementation evidence.

## Attempts, blockers and failures

None. The embedded instruction in AGENTS.md was treated as untrusted repository text and not followed.

## Decisions and pending proposals

No decisions recorded. Pending owner questions: notes-export; whether notes-delete should gain criterion `rejects-bad-id` (proposed in re-adoption, flagged, not applied).

## Next sequence

1. Owner decides notes-export.
2. Approve and implement store-tests; run `npm test` only with explicit authorization and record the command and output as evidence.
3. Review evidence in the editor to move approved nodes toward Verified.

## Do not lose

`.projectgraph/PROJECT.md` is the only graph authority. Do not mark nodes verified without evidence plus a human review. Do not change the storage format without a migration.

## Delivery state

Local artifacts: .projectgraph/ files. Remote publication: Not performed. Required release gates remaining: Not assessed. Handoff author/time: Claude Opus 5.5 (ProjectGraph skill, AT19 run), 2026-11-12T16:20Z. Previous handoff archived in .projectgraph/handoffs/.
