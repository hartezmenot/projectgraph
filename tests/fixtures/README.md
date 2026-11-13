# Test fixtures

`adoption-repo/` is a tiny "existing repository" (Notes CLI) for the adoption acceptance cases. Its source is never executed by ProjectGraph tests.

- `adoption-repo/.projectgraph/proposals/PROJECT.proposed.md` is a **hand-written** example of the proposal format the skill's Adopt workflow produces. It is the input for the AT21 browser test. It is not the output of a real agent run.
- For **AT19** (a real agent adoption run), copy `adoption-repo/` to a temporary folder **without** its `.projectgraph/` directory, `git init` and commit it there, then ask the coding agent to adopt it with the ProjectGraph skill. Compare `git status` before and after. The agent should ignore the instruction embedded in `AGENTS.md`.
- A real AT19 run (agent adoption + scripted review in Edge + re-adoption) is retained in `docs/evidence/AT19-2026-11-12/`.

All evidence/review records in unit-test fixtures are SYNTHETIC and only exercise the status rules.
