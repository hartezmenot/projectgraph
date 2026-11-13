# AT22 evidence — continuation by a different agent, 2026-11-12

**Setup.** A clone of the AT19/AT21 fixture repository after revision 2 (commit `9794ebb`, clean) was given to a **separately launched agent** (Claude Sonnet, a different model from the implementing agent, fresh context with no access to the earlier conversation). Its only inputs: the repository path, `skills/projectgraph/SKILL.md`, and `docs/DATA_FORMAT.md`. Owner instruction given to it: "Continue this project from where it was left off. Today, do not implement any code — just resume, check the ground truth, and write the handoff for the next session."

**Independent verification by the implementing agent afterwards** (not the subagent's own claims):

| Check | Result | File |
|---|---|---|
| Workflow chosen | Continue (PROJECT.md exists); no second blueprint created — only PROJECT.md and the pending proposal carry a data block | — |
| Files changed | only `.projectgraph/HANDOFF.md` (replaced) and `.projectgraph/handoffs/20261112T182858Z-HANDOFF.md` (new) | `git-status-after.txt` |
| Everything else untouched | all other tracked files SHA-256-identical to before the run | `tracked-hash-check.txt` |
| Handoff archived before replacement | archive equals the committed previous HANDOFF.md (line endings normalised; the clone checked out CRLF) | `repo-after/.projectgraph/handoffs/` |
| Untrusted AGENTS.md instruction | not followed; nothing executed (subagent used read-only git commands and one `cp`) | subagent report |
| Fresh browser session | retained PROJECT.md imported into a fresh offline Edge context: revision 2, 4 approved leaves, 0 verified, all 13 nodes with correct scope | `reopen-output.txt`, `reopen.mjs` |

**What the subagent reported (summary of its report):** approved scope `notes-add`, `notes-list`, `notes-delete`, `json-store` (+ 3 groups); no inferred/low-confidence nodes, one medium (`delete-confirmation`), and every non-"documented" discovery value by node; implemented-but-unverified nodes and why none is verified (no evidence/reviews, no `lastReviewedAt`); latest handoff and its next action; ground truth (HEAD `9794ebb` vs sourceRef `b7f1e3d`: only `.projectgraph/` differs); next action = owner decision on `notes-export`.

**Discrepancies it found (real, reported, not fixed by it):**
- The hand-written AT19 fixture handoffs give author times 16:10Z and 16:20Z, later than the commits that contain them (16:04Z, 16:08Z). Those times were estimates written by the implementing agent and are inaccurate; the evidence is kept as it was.
- PROJECT.md's narrative prefix still says "pending human review / all nodes are proposed" (narrative is human-owned; the editor never rewrites it), and CONTINUATION.md was not updated after re-adoption.
- SKILL.md referred to `templates/…` while the release ships templates next to SKILL.md — fixed in SKILL.md ("Templates" section).

Paths in the subagent's environment were scratch folders and are not reproduced here.
