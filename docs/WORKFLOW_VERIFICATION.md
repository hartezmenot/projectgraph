# Human control, scope, and verification

## Four separate questions

1. **Scope:** Is the item an approved requirement, a proposed idea, or deferred work?
2. **Workflow:** Has implementation started, become blocked, failed, or reached review?
3. **Evidence:** What happened for each criterion at a particular source reference and node version?
4. **Review:** Did a human inspect that evidence, and is it still applicable?

A fifth, optional fact comes from repository discovery (ADR-016): **implementation** (`unknown`/`absent`/`partial`/`present`) with a discovery basis and confidence. It records what an agent or human observed in source. It is never an input to the verification algorithm below, never changes display status precedence, and an adopted node with implementation `present` remains unverified until evidence and a human review satisfy every rule.

Never collapse these into a writable `done` boolean. `verified` is a derived display state. The user can enter results and human reviews manually; the app does not run tests or grant authentication-backed approval.

**Light strictness (ADR-027, owner request 2026-12-11).** Strictness that protects truth stays exactly as strict: the predicate below, the draft/apply transaction, immutable evidence/reviews, and no autosave are unchanged. Presentation gets lighter so the strictness is *understandable*, not bypassable: the inspector leads with one plain sentence (“Why not verified yet: …”), Review offers Apply & download in one click, and person-name fields are prefilled with the last name used in this browser (always editable; prefill is not authentication, and the recorded name is whatever the field shows at apply time). A green status disappearing after a criteria/source change is staleness working as designed — the “why” line must make that readable instead of feeling like data loss.

## Apply is not scope approval

All editing first changes a draft. A human reviews a semantic diff and presses Apply with their name and a reason. This accepts the document edit. A node still marked `proposed` remains a proposal; implementation is authorized only when its scope is explicitly changed to `approved` by the owner or authorized reviewer.

Agents may carry out already approved implementation tasks and routine technical choices. They must not reinterpret a brainstorming suggestion, applied proposed node, or stale handoff as permission to expand scope. A later owner instruction can authorize a change; record its source without inventing a quote.

## Workflow choices

`planned` → `in_progress` → `needs_review` is the ordinary path. `blocked` and `failed` are available from any workflow state; rework may return to `in_progress`. This is a manually maintained board, not an automatic scheduler, so unusual transitions are allowed if included in the apply review. Going to `needs_review` is a claim of readiness for review, not completion.

No workflow change can synthesize evidence. Workflow `planned`, `in_progress`, `blocked`, or `failed` prevents verified display even when a historical review exists. Going back to `needs_review` can reuse a still-current review only if the criteria, source, latest evidence, and dependencies still satisfy every rule. An explicit newer reject review remains authoritative until replaced.

## Verification algorithm for a leaf

Evaluate dependencies in topological order. A node has current verified evidence only when ALL of these conditions hold:

1. scope is `approved`, workflow is `needs_review`, and it has ≥ 1 criterion.
2. root sourceRef is not `unversioned`.
3. The last review for the node exists, says `verify`, and matches its current contentVersion and root sourceRef.
4. For every current criterion, find the last evidence record in array order for this node, current contentVersion, root sourceRef, and criterion ID. It exists and its result is `pass`.
5. The review references every one of those latest evidence IDs. All records it references are passing and match the same node/version/reference. One record may cover several criteria.
6. Every outgoing `depends_on` target is effectively `verified`.

An additional passing evidence record that supersedes a cited record requires a fresh review even if its result is unchanged. A new failing record makes the affected criterion fail. Later passing evidence can supersede that failure, but still needs a new human review. Removing a criterion changes the node version, so old reviews cannot silently make a smaller scope green.

## Display status precedence for leaves

Use this exact order; expose the reasons in the inspector:

| Priority | Condition | Display |
|---|---|---|
| 1 | scope proposed / deferred | Proposed / Deferred |
| 2 | workflow failed, OR latest applicable evidence for any criterion fails | Failed |
| 3 | workflow blocked | Blocked |
| 4 | at least one prerequisite is not effectively verified | Blocked, with prerequisite names |
| 5 | complete verification predicate above | Verified — human reviewed |
| 6 | latest review says reject, OR workflow needs_review, OR workflow is planned/in_progress and there is a stale review | Needs review |
| 7 | workflow in_progress | In progress |
| 8 | otherwise | Planned |

“Stale review” means a review exists but version, sourceRef, or latest evidence coverage no longer matches. It is a reason badge, not another writable workflow state. A fresh reject is also a reason badge. Imported records with no review remain unverified. The inspector always shows the underlying workflow even when the display status has higher precedence.

Dependencies are prerequisites, not children. An approved planned node with unmet prerequisites is displayed Blocked; the inspector explains that its underlying workflow is Planned. This is intentional. If a prerequisite is proposed or deferred, its dependent cannot verify.

## Group display and coverage

Groups have no manual completion or evidence. Recursively collect distinct descendant leaves through contains edges. Count all descendant leaves by scope and effective status; do not count intermediate groups in the denominator. Display `verified approved leaves / all approved leaves`, plus proposed and deferred counts. Also show ungrouped leaf counts at the project level.

Group display order: Empty if no leaves; Failed if any approved leaf failed; Blocked if any approved leaf blocked; In progress if any approved leaf is in progress; Needs review if any approved leaf needs review OR any proposed leaf exists; Verified only if at least one approved leaf exists and all approved leaves are verified with zero proposed leaves; otherwise Planned. Deferred-only groups display Deferred. Deferred leaves do not block completion of accepted scope, but their count must remain visible. An empty group never shows 100% or green.

Project totals use every leaf once, not a sum of parent group totals. Filters do not change totals or make hidden failed work disappear from project-level summary.

## Color and labeling

Verified: green with check icon and text. Failed: red with failure text. Blocked/Needs review: amber with distinct labels/icons. In progress: blue, static. Planned: neutral gray. Proposed: purple. Deferred: muted with label. Empty groups: neutral. No animation is required. Never use color as the only indication.

## Scope drift prevention within the editor

The review screen must highlight added/deleted nodes, changed titles/descriptions/criteria/sourcePaths, scope transitions, relation changes, sourceRef changes, evidence/reviews, narrative changes, and layout changes in separate sections. Criteria removal and node deletion are destructive changes, not harmless cleanup. Show old/new values, not just a count of changed fields.

An apply action creates one history record and increments revision once. Cancel keeps the draft for continued editing; Discard draft returns to the baseline. No-op apply is disabled. Evidence and review records already applied cannot be edited in place by the UI. A human can reclassify approved work as proposed/deferred, but that explicit change is visible and removes its verified appearance.

## Manual external workflow

1. Export and retain the current baseline before handing it to an agent.
2. Give the agent PROJECT.md, HANDOFF.md, relevant DECISIONS.md, and a bounded task. It may work offline in any coding tool; no integration is assumed.
3. Have it report source changes and actual evidence. The agent can submit evidence; it must not invent a human review or scope approval.
4. Update sourceRef to the tested retained snapshot, then record evidence and review it.
5. Reimport the candidate file explicitly. Compare against the open baseline when available. If it diverged, choose which complete file to retain after reviewing the diff; never merge automatically.
6. Export/download the applied version, replace the repository copy manually, and update the handoff. Git commits are optional human actions, not app features.

## Honest limits

This design prevents silent in-app changes and surfaces declared drift. It cannot identify source changes unless sourceRef is updated; cannot detect edited files while closed; cannot establish whether a test really ran; and cannot authenticate an imported reviewer name. A first import lacks a prior baseline for historical comparison. For stronger assurance use retained evidence, Git diffs, and independent human review. Future automation must preserve these distinctions rather than relabel manual claims as machine verification.
