---
description: Resume work from the approved ProjectGraph blueprint and latest handoff
---
Use the projectgraph skill (`.opencode/skills/projectgraph/SKILL.md` in this project, or `~/.config/opencode/skills/projectgraph/SKILL.md` globally) and follow its Continue workflow: load PROJECT.md, CONTINUATION.md, and the latest HANDOFF.md; process any unprocessed files in proposals/agent-requests/ graph-first; check the ground truth against the working tree (sourceRef vs HEAD, moved/missing sourcePaths, undocumented additions) and report discrepancies instead of silently fixing the blueprint; then identify the bounded approved task (node IDs, criteria, prerequisites) with me before implementing. During implementation keep proposals/agent-activity.md current (node, step, touched files, drift) so I can watch progress side-by-side in ProjectGraph — approval was for scope at brainstorm time, not per step. Proposed nodes and stale handoff suggestions are not permission to expand scope. If the task you pick needs new scope, use the brainstorm gate instead.

What to work on (optional): $ARGUMENTS
