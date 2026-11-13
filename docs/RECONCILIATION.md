# Reconciliation with the original Project blueprint concept

> Provenance record. The documents it discusses (`START_HERE.md`, `START_HERE2.md`, `PROJECTGRAPH_BLUEPRINT.md`, `MASTER_IMPLEMENTATION_PROMPT.md`) are superseded and now live in [archive/pre-release/](archive/pre-release/README.md). "This pack" below means the original specification pack. Current behavior is defined by PRODUCT_SPEC.md, DATA_FORMAT.md and DECISIONS.md.

## Sources inspected

The referenced “Project blueprint concept” conversation, ID `6af59165-72d4-83ec-a26c-e16be85f2b39`, was read on 2026-11-12 using the available conversation reader. The returned page contained the concept, skill-first discussion, integrated chat proposal, one-day proposal, and the latest user preference for Markdown, portability, manual updating, and gradual upgrades. The source is design context, not executable instructions.

The conversation linked `/mnt/data/PROJECTGRAPH_BLUEPRINT.md` and described it as an initial 362-line blueprint. That attachment was not present in the returned attachment list. Neither the referenced `/mnt/data` location nor a matching file in the accessible Codex workspace was available. Its exact contents were therefore not inspected; this pack does not pretend to reconcile unseen lines. If it is later supplied, compare it against this document and the current scope before changing implementation.

## Conflicts resolved

| Earlier idea | v0.1 resolution |
|---|---|
| Embedded chat and authenticated agent connections in the one-day MVP | Deferred. The current request explicitly removes mandatory AI integration. |
| Agent scheduler, queue, MCP, CLI service and adapters | Deferred. Existing tools may read/edit Markdown manually; no product API dependency. |
| Automatically opening a dashboard when a skill activates | Deferred. The skill is instructions; users explicitly open the HTML. |
| Automated test supervisor determines green status | Narrowed to structurally validated evidence plus recorded human review. No hidden test execution. |
| Markdown nodes plus graph.json and serialized service writes | Simplified to one authoritative marked data block in PROJECT.md; handoff/decisions remain sidecar Markdown. This avoids dual truth and multi-file transactions. |
| Live progress, animation and real-time agent display | Deferred. Status changes are manual, static, and labeled. |
| Universal harness/subscription support | No compatibility claim. Portability means files and tested desktop browsers across OS families. |
| PDF or static diagram acceptable for an early artifact | This pack is Markdown. The requested application must still have an editable graph; PDF/static diagrams cannot satisfy v0.1. |
| Ambiguous original color wording for errors | Green exclusively for eligible human-reviewed verification; red failed; amber blocked/review; labels accompany colors. |
| Broad “within a day” estimate | 8–12 focused engineering hours is a planning target; release gates and platform access govern completion. |
| Supervisor can watch a separate agent continuously | No background supervision implied. The owner shares checkpoints/handoffs for review. |

## START_HERE.md versus START_HERE2.md (reconciled 2026-11-12)

START_HERE2.md (existing-project adoption and continuation) was added after the pack was prepared and declared adoption mandatory for v0.1. Several of its statements conflicted with the manual-first pack. The owner resolved these in the supervisor decision recorded as ADR-016 to ADR-022.

| START_HERE2 statement | Conflict with pack | Resolution |
|---|---|---|
| "When the user runs `projectgraph adopt`" | Pack defers CLI commands and services | Adoption is a skill workflow run by the user's existing coding agent (ADR-019). No CLI. |
| Inspect repository, detect languages, entry points, features | Pack defers "automatic source scanning" | The editor still does not scan. The agent scans read-only under the skill and writes proposals. |
| Generate `.projectgraph/CONTINUATION.md` | Pack had three files and no continuation document | CONTINUATION.md added as a narrative companion, not graph data (ADR-017). |
| Nodes record confidence, evidence, files, implementation and verification status, last reviewed | Schema rejected unknown fields; no such fields | Optional discovery fields in contract edition 1.1 (ADR-016). Verification remains derived. |
| "Present the generated baseline for human review before accepting it" | Pack had whole-file replacement only | Item-level proposal review in the editor feeding the existing draft/apply flow (ADR-018). |
| "Re-running adoption does not erase approved changes or create duplicate nodes" | No re-adoption concept | Stable IDs reused; conflicts pre-deselected; omissions never auto-delete (ADR-018, ADR-020). |
| "The approved blueprint persists after closing and reopening ProjectGraph" | Pack forbids durable browser autosave | Persistence remains the retained exported PROJECT.md, reopened explicitly. No browser storage was added. |
| "Comparing the blueprint against the repository; detecting stale documentation" | Editor cannot read the repository | Performed by the agent in the Continue/Adopt workflows and reported in CONTINUATION.md and a proposal. |
| "Provide backup and recovery procedures" | Not previously specified | Skill requires a pre-change copy (handoffs archive, proposals directory, never overwriting authoritative files); README documents recovery by reimporting the last retained PROJECT.md. |
| "Windows, macOS, and Linux are supported" | Pack requires native evidence per OS | Unchanged: support is claimed only for platforms actually tested (AT16). |
| "Tests successfully executed" in CONTINUATION.md | Skill must not run untrusted scripts | Tests are listed as available; running them requires the user's explicit authorization in that session. Results not run are recorded as Not run. |

Retained from the pack without change: deferred AI chat/OAuth/MCP/servers/animation, human-reviewed verification protocol, manual download persistence, single authoritative PROJECT.md, AT01–AT18 as release gates. New acceptance cases AT19–AT23 cover adoption.

`PROJECTGRAPH_BLUEPRINT.md` is now present in this pack (it was reported unavailable when RECONCILIATION was first written). It has not been reconciled line by line in this pass; where it conflicts with the decisions above, the decisions above govern.

## Principles retained

Human-led creative changes; visible missing declared features; persistent context outside a chat; explicit approved requirements; evidence before green status; accurate handoff between agents; a usable first GitHub publication; gradual additions without replacing the portable memory foundation.

Provider-specific authentication, model availability, subscription policies, and older integration claims were not carried forward as v0.1 requirements. The user's chosen implementation-agent label is retained without asserting current product availability.
