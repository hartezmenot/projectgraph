---
description: Check the existing ProjectGraph project and open it for review
---
Use the projectgraph skill (`.opencode/skills/projectgraph/SKILL.md` in this project, or `~/.config/opencode/skills/projectgraph/SKILL.md` globally) and follow its open-for-checking fast path, read-only toward authoritative files: run check-project.mjs on `.projectgraph/PROJECT.md` and quote any FAIL items with their exact locations before doing anything else, then generate/refresh `projectgraph-open.html` with make-openable.mjs, open it if your harness can (otherwise give me the exact path), and summarize revision/sourceRef freshness, waiting proposals, and the main why-not-verified reasons. Do not edit PROJECT.md, approve scope, or record reviews in this command.

Extra request details (optional): $ARGUMENTS
