---
description: Scan an existing project and propose a ProjectGraph blueprint for human review
---
Use the projectgraph skill (`.opencode/skills/projectgraph/SKILL.md` in this project, or `~/.config/opencode/skills/projectgraph/SKILL.md` globally) and follow its Adopt workflow: read-only inspection of the repository, then write `.projectgraph/proposals/PROJECT.proposed.md` and `CONTINUATION.proposed.md` without modifying existing project files or running untrusted project scripts. Classify every finding (documented / observed / inferred / undocumented / missing / planned, with confidence and evidence), mark every new node scope=proposed, and never invent verification. Then run check-project.mjs on the result, generate/refresh the openable copy (make-openable.mjs), and tell me the exact file to double-click plus a short summary of counts and surprises. Do not implement anything as part of this command.

Extra request details (optional): $ARGUMENTS
