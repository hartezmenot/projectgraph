# AT19 evidence — real agent adoption run, 2026-11-12

Retained output of the AT19/AT21/AT23 run described in [../../TEST_REPORT-2026-11-12.md](../../TEST_REPORT-2026-11-12.md). The run happened in a scratch copy of `tests/fixtures/adoption-repo/` (without its hand-written `.projectgraph/`), committed to a throwaway Git repository.

| File | What it is |
|---|---|
| `before.sha256` | SHA-256 of every tracked fixture file at the baseline commit `b7f1e3d` |
| `source-hash-check.txt` | `sha256sum -c before.sha256` after the whole run: all OK |
| `git-log.txt` | `git log --stat`: baseline, adoption (rev 1), re-adoption + handoff (rev 2); only `.projectgraph/` paths changed |
| `repo-after/.projectgraph/` | Final `.projectgraph/` folder: PROJECT.md (revision 2), CONTINUATION.md, DECISIONS.md, HANDOFF.md, `handoffs/` archive, latest `proposals/` |
| `scripts/adopt.mjs` | The agent's Adopt output generator (claims come from reading the fixture files; writes only `proposals/`) |
| `scripts/readopt.mjs` | The agent's one-shot re-adoption generator (run once against revision 1; running it again re-adds its new node) |
| `scripts/review.mjs` | Playwright script that **stands in for the human reviewer** in Edge against `dist/projectgraph.html` (file://, offline) |
| `scripts/check.ts`, `scripts/inspect.ts` | Validate/inspect a document with the app's own loader and status derivation (`npx vite-node`) |

Scripts contain absolute paths of the machine and folder layout used on 2026-11-12; adjust them before re-running.

Limitations: the reviewer was scripted, not a human. The adopting agent was the same agent that implemented ProjectGraph (AT22 requires a different agent and is Not run).

## Corrections and notes added later (2026-11-12, session #6)

- The author times written into the fixture handoffs (`… 2026-11-12T16:10Z`, `… 16:20Z`) were estimates by the implementing agent and are **inaccurate**: they are later than the commits that contain them (`3f04fc4` at 16:04Z, `9794ebb` at 16:08Z). Found by the AT22 agent. The files are kept unchanged as the record of what was written.
- `check.ts` / `inspect.ts` were run with `npx vite-node` from vitest 2.1.9. After the dev-tool upgrade (vitest 4.1.12) vite-node is no longer installed; run them with `npx vite-node@2.1.9 …` if needed.
- `initial-adoption/` holds the agent's original adoption proposal (from commit `3f04fc4`), kept for the human review in `docs/MANUAL_TESTS.md` (M2).
