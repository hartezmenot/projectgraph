# Archive — pre-release specification pack (superseded)

> **Historical, superseded documents. Do not follow them.** They describe ProjectGraph before and during the first implementation sessions (2026-11-12) and are kept only as a record. Where they disagree with the current documents, the current documents win.

Current sources of truth: [README](../../../README.md), [QUICKSTART](../../../QUICKSTART.md), [AGENTS.md](../../../AGENTS.md), [PRODUCT_SPEC](../../PRODUCT_SPEC.md), [DATA_FORMAT](../../DATA_FORMAT.md), [DECISIONS](../../DECISIONS.md), [HANDOFF](../../../HANDOFF.md). How the earlier documents were reconciled: [RECONCILIATION](../../RECONCILIATION.md).

| File | What it was | Status |
|---|---|---|
| `START_HERE.md` | Entry point of specification pack 1.0 | Superseded by README.md and AGENTS.md |
| `START_HERE2.md` | Later owner note making existing-project adoption mandatory | Reconciled into ADR-016–ADR-022; its CLI wording was rejected (ADR-019) |
| `MASTER_IMPLEMENTATION_PROMPT.md` | Original implementation brief for the coding agent | Superseded by AGENTS.md and HANDOFF.md |
| `PROJECTGRAPH_BLUEPRINT.md` | Original long-form product blueprint | Never reconciled line by line; not a specification |
| `MANIFEST.sha256` | Checksums of the original pack's files | Stale: does not describe this repository |
| `PACK_VALIDATION.md` | Validation notes for the original pack | Stale: not a test result for the application |
| `migrate-to-root.mjs` | One-off script (session #5) that copied the application from the pack folder to the repository root | Obsolete; do not run. Not part of the original pack |

The files are unmodified copies (moved from the repository root on 2026-11-12, Supervisor Directive 004) and are stored without line-ending conversion. Relative links inside them point to their old locations and may not resolve. SHA-256:

```text
0cbfc20f5b12c9d735fa10389e6f030713ca30024d92b47f7966838bcb93901c  START_HERE.md
887eec92b26c7b3cd28f1fea60cde4d2c24841caef84386dbd47f7890f87116e  START_HERE2.md
506a5cea8103a40fe55b2c44b4fe900a609993a45fb7eba3db9494cbbb35856e  MASTER_IMPLEMENTATION_PROMPT.md
4ba6663cdcee6c7427e42d463b82e8d4fa0ba8ad65884e8d12b438ba06af244f  PROJECTGRAPH_BLUEPRINT.md
27cb581dabc9217740e59f84d1f268728ca89df29214bd78f5db05d5afbd00d3  MANIFEST.sha256
ce3c0a6b0b90227629491eef6b2b03fb1df3ebfe1b60ece2da621646c61cd40a  PACK_VALIDATION.md
```
