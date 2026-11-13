# Editor behavior and user experience

## Layout

Top bar: project name, revision, sourceRef, New, Import/reload, Review changes, Download PROJECT.md, Download handoff. Show `Draft changes`, `Applied — not yet exported`, or `Download requested` accurately. Display the persistent short hint “Keep the downloaded Markdown file; this editor does not save into your project folder.”

Main area: graph canvas and toggleable list. Side inspector: selected node title/type, scope, workflow, derived status and reasons, description, criteria, source paths, evidence, review history, and relationship controls. Footer/toolbar: search, status/scope filters, fit, zoom, legend, and whole-project counts.

The graph may use a visible grid, but no activity animation, pulsing, or simulated execution. Nodes must show title, type, scope/status text, and stale/blocked reasons on selection. Edges have arrow direction and relation type; contains and depends_on must be visually distinguishable.

## Start and empty states

Offer Create project, Import PROJECT.md, and Load sample. The sample is labeled “Illustrative planning data — no implementation verified.” It must not open as the user's project automatically. Creating a project asks for name and stable ID; initializes revision 0, sourceRef `unversioned`, no nodes/edges/evidence/reviews/history, viewport `(0,0,1)`, and a short editable narrative. No mandatory setup wizard.

## Editing

- Add node with a unique stable ID (generated default, editable only before creation), title and kind; leaf defaults proposed/planned. Add at a sensible visible position.
- Inspector fields use explicit form save into draft or consistent immediate draft updates. Invalid forms cannot be applied. Keep valid baseline untouched.
- Add/edit/remove/reorder acceptance criteria. Show which existing verification will become stale before apply.
- Connect using drag handles AND a keyboard-accessible source/type/target form. Select edge and delete, with impact preview. Reject invalid relation choices early and validate again on apply/import.
- Drag nodes, pan, zoom and fit. The list provides all domain operations and a position form so dragging is not the only editing route.
- Delete node shows incident edges and evidence/reviews being removed. Group deletion preserves children after explicit confirmation; there is no silent recursive delete.
- Narrative prefix and suffix are edited in plain-text fields in a Project details panel. Never interpret their Markdown as instructions.

## Evidence and review

Evidence entry selects one leaf and criterion IDs, result, method, summary, optional artifact path, recorder, and timestamp. Display the immutable binding to node version and sourceRef. Dates may default to current UTC; users may enter the actual observation time. Explain that evidence is recorded from external work. Refuse entry while the node definition/dependencies/sourceRef have unapplied edits.

Review shows each criterion, the latest matching result, its procedure/summary/path, and dependency blockers. For verify, require coverage with passing latest evidence, a non-`unversioned` sourceRef, and a human name, notes, and checkbox “I inspected these criteria and evidence.” The user may record a positive evidence review while dependencies remain blocked, but the UI explains the node will stay Blocked. Reject review requires a reason and does not require evidence. Confirmation records the review in the draft; Apply is still the document commit.

The app never substitutes its own identity for the reviewer. Imported review records are marked “Recorded reviewer”, not “Authenticated reviewer.”

## Review/apply

Group changes by scope/definition, relationships, execution/evidence, narrative, and layout. Show old/new text and IDs. Include version increments and verification invalidation. The human enters their name and why the change is being applied. Approving new scope is visible as `proposed → approved`, never inferred from clicking Apply. A change summary remains visible when the dialog scrolls. Apply validates atomically; any error leaves baseline and revision unchanged.

## Import and divergence

Read the candidate in isolation. On parse/validation failure, show the failing path and fix guidance; retain the current project and draft. A valid import with the same ID and different content opens a semantic comparison. Any existing draft must first be reviewed/exported or explicitly discarded. For an applied baseline not yet exported, offer Download then retry, Replace anyway, or Cancel.

Show candidate revision versus open revision and warn on equal/lower revisions with differing content, missing history, altered evidence/reviews, and version-rule violations. Changes in definitions require exactly one contentVersion increment for a one-revision candidate; for a jump of multiple revisions require a strictly larger version and display that intermediate definitions cannot be reconstructed from summary history. A mismatch is a divergence warning requiring deliberate replacement, not an automatic repair. Internal schema/semantic invalidity is always a hard rejection.

Replacement means adopting a complete imported snapshot after review; it does not append a fictitious apply event or alter the imported revision. A different ID is a project switch and must not compare node IDs as the same entities. No merge button in v0.1. Exact same semantic data and narrative is a no-op reload even if JSON formatting differs.

## Discovery metadata (ADR-016)

The inspector has a Discovery section for leaves and groups: implementation (leaves only), discovery basis, confidence, inference evidence lines, source references (path + note), and the read-only `lastReviewedAt`. Edits go to the draft like any other field and never change contentVersion. A "Mark discovery reviewed" button records that the human confirmed the metadata; the timestamp is set to the Apply time. Nodes whose discovery is `inferred`, `undocumented`, or `missing`, or whose confidence is `low`, have a dashed outline plus a text tag (e.g. "Inferred · low"). Implementation `present` is shown as "Implementation: present (unverified)" unless the derived status is Verified.

## Proposal review (ADR-018)

Top bar: **Review proposal…** opens a file picker. The candidate is parsed and validated like any import; invalid proposals are rejected with the same errors and nothing changes. A proposal with a different project ID than the open project is refused. With no project open, the comparison base is an empty revision-0 shell with the proposal's ID and title.

The dialog lists items grouped as Additions, Changes, Omissions, Rejected, each with a checkbox, old/new values, and flags: Conflict (reason), Possible duplicate of `<id>` with the identity reason (a conflict), Shares source files with `<ids>` (informational, not a conflict), Stale base (proposal built on revision N < open revision). Default selection: non-conflicting additions and changes selected; conflicts, omissions, edge removals, evidence additions, narrative and sourceRef changes deselected. Rejected items (new review records, edits to existing evidence/reviews) have no checkbox. Edges whose endpoint node is not selected are disabled with an explanation. "Add selected to draft" copies the items into the current draft and closes; the normal Review & Apply records them. Cancel changes nothing. A narrative difference that consists only of CRLF/LF line endings is not listed. Items already equal to the draft show as "Already in draft" and are not selectable, so reviewing the same proposal twice never duplicates nodes.

## Continuation snapshot

"Download continuation snapshot" generates a CONTINUATION.md draft from the applied baseline: identity fields, implemented/partial/missing features by discovery metadata, low-confidence items, verification counts, and "Not supplied — complete from repository inspection" for sections the editor cannot know. It is a starting point for the human or agent, not an automatic merge with an existing CONTINUATION.md.

## Download behavior

Offer PROJECT.md with the current applied data and preserved narrative. Do not include an unapplied draft. Use a Blob download; release the object URL after the browser has had time to consume it. Make no assumption about the browser's download folder or collision renaming. Explain that the user may need to rename `PROJECT (1).md` to `PROJECT.md` when replacing their copy.

If a browser refuses a download, display a readable error and offer a plain-text export panel for manual copying. Do not mark the project as exported on a caught error. A requested download is not a guaranteed disk write; permanent durability is confirmed only by reopening the retained file.

Handoff download asks for session summary, actual work, remaining work, blockers, evidence links, and next action. Prepopulate project ID/revision/sourceRef and computed counts from the baseline. Defaults say “Not supplied”, never “All tests pass.” Do not claim to merge the existing HANDOFF.md; tell the user to compare and replace it manually.

## Accessibility and scale

Every control has an accessible name; forms have labels/errors; keyboard focus is visible and returns to the triggering control on dialog close. Escape cancels dialogs without applying. Delete must not remove nodes while typing in a field. The list supports selecting/editing every node and creating/deleting every relation without dragging. Status is text plus icon and color. Search matches case-insensitive title and ID; scope/status filters are ANDed with search. Hidden nodes' edges are hidden, but global coverage counts remain unchanged. Fit fits visible nodes.

Do not claim a formal accessibility certification. Test keyboard completion of the core journey. At 200 nodes/400 edges on the recorded reference machine, import-to-interactive should be ≤ 3 seconds and form response/drag should remain usable (target ≤ 100 ms for common state updates); collect measurements and describe hardware rather than claiming universal performance.
