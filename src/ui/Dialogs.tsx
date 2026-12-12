import { useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import type { Issue } from '../document/envelope';
import { applyDraft } from '../domain/apply';
import type { CandidateComparison } from '../domain/compare';
import { diffDocuments, SECTION_TITLES, type DiffItem, type SectionKey } from '../domain/diff';
import { applyProposalSelection, type ProposalItem, type ProposalReview } from '../domain/proposal';
import { nowUtc } from '../domain/revision';
import { ID_PATTERN, NODE_KINDS, type NodeKind, type Project, type ProjectDocument } from '../domain/types';
import { addNode, deletionImpact, setProjectFields, slugId, takenNodeIds, uniqueIdFrom } from '../state/edits';
import { Field, IssueList, Modal } from './common';
import { ScreenPreviewSvg } from './ScreenPreview';
import type { PreviewElement, NodePreview } from '../platform/screenPreview';
import type { DisplayStatus } from '../domain/status';
import { getRememberedName, rememberName } from '../platform/rememberedName';

// ---------------- Review & apply ----------------

const SECTION_ORDER: SectionKey[] = ['definition', 'relationships', 'evidence', 'discovery', 'project', 'narrative', 'layout', 'consequences'];

function DiffList({ items }: { items: DiffItem[] }) {
  return (
    <div className="diff">
      {SECTION_ORDER.map((sec) => {
        const its = items.filter((i) => i.section === sec);
        if (!its.length) return null;
        return (
          <section key={sec}>
            <h3>{SECTION_TITLES[sec]} ({its.length})</h3>
            <ul>
              {its.map((it, k) => (
                <li key={k} className={it.destructive ? 'destructive' : ''}>
                  {it.destructive && <strong>⚠ </strong>}
                  {it.text}
                  {(it.old !== undefined || it.new !== undefined) && (
                    <div className="oldnew">
                      {it.old !== undefined && <div className="old"><span className="sr-label">Old:</span><pre>{it.old}</pre></div>}
                      {it.new !== undefined && <div className="new"><span className="sr-label">New:</span><pre>{it.new}</pre></div>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export function ReviewDialog(props: {
  base: ProjectDocument;
  draft: ProjectDocument;
  markReviewed: ReadonlySet<string>;
  onCancel: () => void;
  onDiscard: () => void;
  onApplied: (doc: ProjectDocument, info: { actor: string; reason: string }) => void;
  onApplyAndDownload?: (doc: ProjectDocument, info: { actor: string; reason: string }) => void;
}) {
  const diff = useMemo(() => diffDocuments(props.base, props.draft, props.markReviewed), [props.base, props.draft, props.markReviewed]);
  // Prefilled from the last name used in this browser (ADR-027); always editable here.
  const [actor, setActor] = useState(() => getRememberedName());
  const [reason, setReason] = useState('');
  const [issues, setIssues] = useState<Issue[]>([]);
  const destructive = diff.items.filter((i) => i.destructive).length;
  return (
    <Modal
      title="Review changes"
      wide
      onClose={props.onCancel}
      footer={
        <div className="review-foot">
          <div className="sticky-summary" aria-live="polite">
            {diff.empty ? 'No changes.' : `${diff.items.length} change item(s); ${destructive} destructive or invalidating. Applying creates revision ${props.base.project.revision + 1}.`}
          </div>
          <Field label="Your name (person applying)"><input value={actor} onChange={(e) => setActor(e.target.value)} /></Field>
          <Field label="Reason for this change"><input value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <IssueList issues={issues} title="Not applied:" />
          <div className="row">
            <button
              type="button"
              disabled={diff.empty || !actor.trim() || !reason.trim()}
              onClick={() => {
                rememberName(actor);
                const r = applyDraft({ base: props.base, draft: props.draft, actor, reason, at: nowUtc(), markReviewed: props.markReviewed });
                if (!r.ok) setIssues(r.issues);
                else props.onApplied(r.value, { actor: actor.trim(), reason: reason.trim() });
              }}
            >
              Apply
            </button>
            {props.onApplyAndDownload && (
              <button
                type="button"
                className="primary"
                disabled={diff.empty || !actor.trim() || !reason.trim()}
                onClick={() => {
                  rememberName(actor);
                  const r = applyDraft({ base: props.base, draft: props.draft, actor, reason, at: nowUtc(), markReviewed: props.markReviewed });
                  if (!r.ok) setIssues(r.issues);
                  else props.onApplyAndDownload!(r.value, { actor: actor.trim(), reason: reason.trim() });
                }}
              >
                Apply &amp; download PROJECT.md
              </button>
            )}
            <button type="button" onClick={props.onCancel}>Cancel (keep draft)</button>
            <button type="button" className="danger" disabled={diff.empty} onClick={props.onDiscard}>Discard draft…</button>
          </div>
          <p className="muted">Apply accepts this document edit. It does not approve proposed scope: only explicit “proposed → approved” changes listed above do that.</p>
        </div>
      }
    >
      {diff.empty ? <p>The draft matches the applied baseline.</p> : <DiffList items={diff.items} />}
    </Modal>
  );
}

export function ConfirmDialog(props: { title: string; children: ReactNode; confirmLabel: string; danger?: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal
      title={props.title}
      onClose={props.onCancel}
      footer={
        <div className="row">
          <button type="button" className={props.danger ? 'danger' : 'primary'} onClick={props.onConfirm}>{props.confirmLabel}</button>
          <button type="button" onClick={props.onCancel}>Cancel</button>
        </div>
      }
    >
      {props.children}
    </Modal>
  );
}

// ---------------- Bulk scope approval (ADR-028) ----------------

export function ApproveAllDialog(props: {
  nodes: { id: string; title: string; kind: string }[];
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      title="Approve all proposed nodes?"
      onClose={props.onCancel}
      footer={
        <div className="row">
          <button type="button" className="primary" onClick={props.onConfirm}>
            Approve {props.nodes.length} into draft
          </button>
          <button type="button" onClick={props.onCancel}>
            Cancel
          </button>
        </div>
      }
    >
      <p>
        These {props.nodes.length} proposed feature(s)/task(s) will change scope from <strong>proposed → approved</strong> in your draft. This
        approves them as intended work; it does <strong>not</strong> verify anything — evidence and human review are still required per node. Nothing is
        applied until you Review &amp; Apply, where every scope change is listed.
      </p>
      <ul className="plain approve-list">
        {props.nodes.map((n) => (
          <li key={n.id}>
            {n.title} <span className="muted">({n.id} · {n.kind})</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

// ---------------- Screen previews (ADR-035) ----------------

export function ScreenPreviewDialog(props: {
  screens: NodePreview[];
  statusOf: (nodeId: string) => DisplayStatus | undefined;
  nodeTitleOf: (nodeId: string) => string | undefined;
  onPickNode: (nodeId: string) => void;
  onAskNode: (nodeId: string) => void;
  onClose: () => void;
}) {
  const [screenIdx, setScreenIdx] = useState(0);
  const [picked, setPicked] = useState<PreviewElement | null>(null);
  const screen = props.screens[Math.min(screenIdx, props.screens.length - 1)];
  if (!screen) return null;
  return (
    <Modal
      title="Screen previews"
      wide
      onClose={props.onClose}
      footer={
        <div className="review-foot">
          {picked?.nodeId ? (
            <div className="row">
              <span data-testid="picked-element">
                Picked: <strong>{picked.label}</strong> → {props.nodeTitleOf(picked.nodeId) ?? picked.nodeId} ({picked.nodeId})
              </span>
              <button type="button" className="primary" onClick={() => props.onAskNode(picked.nodeId!)}>
                Ask agent about this
              </button>
            </div>
          ) : (
            <p className="muted">Click a tab, panel, or button to pick its node — then ask the agent for a change on that node. Graph first; nothing implements until you accept.</p>
          )}
          <div className="row">
            <button type="button" onClick={props.onClose}>
              Close preview
            </button>
          </div>
        </div>
      }
    >
      {props.screens.length > 1 && (
        <div className="row" role="group" aria-label="Screens">
          {props.screens.map((s, i) => (
            <button
              key={s.nodeId}
              type="button"
              aria-pressed={i === screenIdx}
              className={i === screenIdx ? 'primary' : ''}
              onClick={() => {
                setScreenIdx(i);
                setPicked(null);
              }}
            >
              {s.spec.title}
            </button>
          ))}
        </div>
      )}
      <ScreenPreviewSvg
        spec={screen.spec}
        statusOf={props.statusOf}
        nodeTitleOf={props.nodeTitleOf}
        pickedId={picked?.id}
        onPick={(el) => {
          setPicked(el);
          if (el.nodeId) props.onPickNode(el.nodeId);
        }}
      />
      <p className="muted">
        Lite mock from {screen.spec.title} ({screen.nodeTitle}); the dot on each part shows its node's live status. Clicking a part selects that node behind
        this dialog.
      </p>
    </Modal>
  );
}

// ---------------- Brainstorm options (ADR-036) ----------------

export interface OptionView {
  groupId: string;
  title: string;
  description: string;
  approved: boolean;
  leaves: { id: string; title: string; kind: string; scope: string; criteriaCount: number }[];
}

export function OptionsDialog(props: {
  options: OptionView[];
  onApproveOptions: (groupIds: string[], notes: Record<string, string>) => void;
  onClose: () => void;
}) {
  const [tabIdx, setTabIdx] = useState(0);
  const [ticked, setTicked] = useState<Set<string>>(() => new Set(props.options.filter((o) => o.approved).map((o) => o.groupId)));
  const [notes, setNotes] = useState<Record<string, string>>({});
  const current = props.options[Math.min(tabIdx, props.options.length - 1)];
  if (!current) return null;
  const shortTitle = current.title.split('—')[0].trim();
  const toggle = (id: string) =>
    setTicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return (
    <Modal
      title="Choose an option"
      wide
      onClose={props.onClose}
      footer={
        <div className="review-foot">
          <div className="sticky-summary">
            {ticked.size} option(s) ticked. Approving puts their nodes into your draft — Review &amp; Apply opens next; approval is scope only, not verification.
          </div>
          <div className="row">
            <button type="button" className="primary" disabled={ticked.size === 0} onClick={() => props.onApproveOptions([...ticked], notes)}>
              Approve ticked options ({ticked.size})
            </button>
            <button type="button" onClick={() => props.onApproveOptions(props.options.map((o) => o.groupId), notes)}>
              Approve all — add every option
            </button>
            <button type="button" onClick={props.onClose}>
              Later
            </button>
          </div>
        </div>
      }
    >
      <div className="row" role="group" aria-label="Options">
        {props.options.map((o, i) => (
          <button key={o.groupId} type="button" aria-pressed={i === tabIdx} className={i === tabIdx ? 'primary' : ''} onClick={() => setTabIdx(i)}>
            {o.approved ? '✓ ' : ticked.has(o.groupId) ? '☑ ' : ''}
            {o.title.split('—')[0].trim()}
          </button>
        ))}
      </div>
      <h3>{current.title}</h3>
      <p className="pre">{current.description.split('```pg-preview')[0].trim()}</p>
      <ul className="plain">
        {current.leaves.map((l) => (
          <li key={l.id}>
            <span className={`badge status-${l.scope === 'approved' ? 'verified' : 'proposed'}`}>{l.scope}</span> {l.title}{' '}
            <span className="muted">({l.id} · {l.kind} · {l.criteriaCount} criteria)</span>
          </li>
        ))}
      </ul>
      <label className="check">
        <input type="checkbox" checked={ticked.has(current.groupId)} onChange={() => toggle(current.groupId)} /> I like this option
      </label>
      <Field label={`Notes for ${shortTitle}`}>
        <textarea
          rows={2}
          placeholder="I like this part because… (saved into the graph when you approve)"
          value={notes[current.groupId] ?? ''}
          onChange={(e) => setNotes((n) => ({ ...n, [current.groupId]: e.target.value }))}
        />
      </Field>
      <p className="muted">“Blocked” in this brainstorm means waiting on prerequisites/approval — not failure. Nothing here implements code; approval opens Review &amp; Apply for the graph change only.</p>
    </Modal>
  );
}

// ---------------- Note for agent (ADR-039) ----------------

export function AgentNoteDialog(props: {
  mode: 'approval' | 'standalone';
  contextLabel?: string;
  onSend: (note: string) => Promise<string>;
  onCancel: () => void;
}) {
  const [note, setNote] = useState('');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const approval = props.mode === 'approval';
  const chips = approval
    ? ['Start with the first group. ', 'Start with Settings first, then the rest. ', 'Small/risky parts last. ']
    : ['I want to: ', 'Options matter here: ', 'Start with: '];
  return (
    <Modal
      title={approval ? 'Note for the agent' : 'Brainstorm note'}
      onClose={props.onCancel}
      footer={
        <div className="review-foot">
          {result ? (
            <div className="row">
              <span role="status">{result}</span>
              <button type="button" className="primary" onClick={props.onCancel}>
                Close
              </button>
            </div>
          ) : (
            <div className="row">
              <button
                type="button"
                className="primary"
                disabled={busy || !note.trim()}
                onClick={async () => {
                  setBusy(true);
                  const msg = await props.onSend(note.trim());
                  setResult(msg);
                  setBusy(false);
                }}
              >
                {approval ? 'Send note & review approval' : 'Send brainstorm note'}
              </button>
              <button type="button" onClick={props.onCancel}>
                Cancel
              </button>
            </div>
          )}
        </div>
      }
    >
      <p className="muted">
        {approval
          ? `Picked: ${props.contextLabel ?? ''}. Where should the agent start, and what should it know? This note is saved into the graph (DECIDE node) with your approval and reaches the waiting agent at Apply.`
          : `No chat prompt needed: write what you want to brainstorm${props.contextLabel ? ` around ${props.contextLabel}` : ''}. Sending saves it where the waiting agent reads it on wake — options in the graph come back for your approval.`}
      </p>
      <div className="row">
        {chips.map((chip) => (
          <button key={chip} type="button" onClick={() => setNote((v) => (v.endsWith(chip) ? v : v + chip))}>
            {chip.trim()}
          </button>
        ))}
      </div>
      <Field label={approval ? 'Note for the agent — where to start / preferences' : 'What do you want to brainstorm?'}>
        <textarea
          id="agent-note-text"
          rows={4}
          placeholder={approval ? 'e.g. Start with Settings first, then Login/Logout. Keep the phone snapshot updated.' : 'e.g. I want a profile page with avatar upload. Options matter for offline vs server upload.'}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
    </Modal>
  );
}

// ---------------- Proposal review ----------------

export function ProposalDialog(props: {
  draft: ProjectDocument;
  proposal: ProjectDocument;
  review: ProposalReview;
  firstAdoption: boolean;
  queueLabel?: string;
  cancelLabel?: string;
  onCancel: () => void;
  onReject?: () => void;
  onAccept: (draft: ProjectDocument) => void;
}) {
  const { review } = props;
  const [selected, setSelected] = useState<Set<string>>(() => new Set(review.items.filter((i) => i.selectable && i.defaultSelected).map((i) => i.key)));
  const [issues, setIssues] = useState<Issue[]>([]);
  const toggle = (k: string) => setSelected((s) => {
    const n = new Set(s);
    if (n.has(k)) n.delete(k);
    else n.add(k);
    return n;
  });
  const groups: { title: string; filter: (i: ProposalItem) => boolean }[] = [
    { title: 'Additions', filter: (i) => ['node-add', 'edge-add', 'evidence-add'].includes(i.kind) },
    { title: 'Changes to existing nodes', filter: (i) => i.kind === 'node-field' },
    { title: 'Project and narrative', filter: (i) => ['project-title', 'project-sourceRef', 'narrative-prefix', 'narrative-suffix'].includes(i.kind) },
    { title: 'Omissions and removals', filter: (i) => ['node-omit', 'edge-remove'].includes(i.kind) },
    { title: 'Rejected (cannot be accepted)', filter: (i) => i.kind === 'rejected' },
  ];
  const selectable = review.items.filter((i) => i.selectable);
  return (
    <Modal
      title={`Review proposal for ${review.projectId}`}
      wide
      onClose={props.onCancel}
      footer={
        <div className="review-foot">
          <div className="sticky-summary" aria-live="polite">
            {selected.size} of {selectable.length} selectable item(s) selected · {review.items.filter((i) => i.conflict).length} flagged · {review.unchangedNodeCount} existing node(s) unchanged
          </div>
          <IssueList issues={issues} title="Selection not added:" />
          <div className="row">
            <button
              type="button"
              className="primary"
              disabled={selected.size === 0}
              onClick={() => {
                const r = applyProposalSelection(props.draft, props.proposal, review, selected);
                if (!r.ok) setIssues(r.issues);
                else props.onAccept(r.value);
              }}
            >
              Add selected to draft
            </button>
            <button type="button" onClick={() => setSelected(new Set(selectable.filter((i) => !i.conflict).map((i) => i.key)))}>Select non-conflicting</button>
            <button type="button" onClick={() => setSelected(new Set())}>Select none</button>
            {props.onReject && (
              <button type="button" className="danger" onClick={props.onReject}>
                Reject proposal
              </button>
            )}
            <button type="button" onClick={props.onCancel}>
              {props.cancelLabel ?? 'Cancel'}
            </button>
          </div>
          <p className="muted">
            Selected items go into your draft only — nothing is applied or exported until you Review &amp; Apply and Download PROJECT.md. Reject and
            Later change nothing on disk: the proposal file stays in <code>proposals/</code> as the durable waiting copy. Agents cannot approve scope or
            record human reviews.
          </p>
        </div>
      }
    >
      {props.queueLabel && <p className="notice">{props.queueLabel}. Accepting puts items in your draft and opens the next proposal; Reject removes this one from this session's waiting list (file untouched); Later keeps it waiting.</p>}
      {props.firstAdoption && <p className="notice">No project is open: this proposal will start a new project at revision 0. Accepted items become revision 1 when you apply.</p>}
      {review.notices.map((n, k) => <p key={k} className="warn">{n}</p>)}
      {review.items.length === 0 && <p>The proposal matches the current draft. Nothing to review.</p>}
      {groups.map((g) => {
        const its = review.items.filter(g.filter);
        if (!its.length) return null;
        return (
          <section key={g.title} className="proposal-group">
            <h3>{g.title} ({its.length})</h3>
            <ul className="plain">
              {its.map((it) => (
                <li key={it.key} className={`proposal-item${it.conflict ? ' conflict' : ''}`}>
                  <label className="check">
                    {it.selectable ? (
                      <input type="checkbox" checked={selected.has(it.key)} onChange={() => toggle(it.key)} />
                    ) : (
                      <input type="checkbox" disabled checked={false} aria-label="Not selectable" />
                    )}
                    <span>{it.title}</span>
                  </label>
                  {it.flags.length > 0 && <ul className="flags">{it.flags.map((f, k) => <li key={k}>{f}</li>)}</ul>}
                  {it.requires.length > 0 && <div className="muted">Requires: {it.requires.join(', ')}</div>}
                  {(it.old !== undefined || it.new !== undefined) && (
                    <div className="oldnew">
                      {it.old !== undefined && <div className="old"><span className="sr-label">Current:</span><pre>{it.old}</pre></div>}
                      {it.new !== undefined && <div className="new"><span className="sr-label">Proposed:</span><pre>{it.new}</pre></div>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </Modal>
  );
}

// ---------------- Import comparison ----------------

export function ImportCompareDialog(props: {
  base: ProjectDocument;
  candidate: ProjectDocument;
  comparison: CandidateComparison;
  unexported: boolean;
  onReplace: () => void;
  onDownloadFirst: () => void;
  onCancel: () => void;
}) {
  const diff = useMemo(
    () => (props.comparison.kind === 'switch' ? null : diffDocuments(props.base, props.candidate)),
    [props.base, props.candidate, props.comparison.kind],
  );
  const c = props.comparison;
  return (
    <Modal
      title={c.kind === 'switch' ? 'Open a different project?' : 'Compare imported file with the open project'}
      wide
      onClose={props.onCancel}
      footer={
        <div className="row">
          <button type="button" className={c.kind === 'diverged' ? 'danger' : 'primary'} onClick={props.onReplace}>
            {c.kind === 'switch' ? 'Open the other project' : 'Replace with the imported snapshot'}
          </button>
          {props.unexported && <button type="button" onClick={props.onDownloadFirst}>Download current PROJECT.md first</button>}
          <button type="button" onClick={props.onCancel}>Cancel</button>
        </div>
      }
    >
      <p>
        Open: <code>{props.base.project.id}</code> revision {props.base.project.revision}. Imported: <code>{props.candidate.project.id}</code> revision {props.candidate.project.revision}.
      </p>
      {props.unexported && <p className="warn">The open project has applied changes that have not been downloaded. Replacing discards them from this editor.</p>}
      {c.warnings.length > 0 && (
        <div className="issues" role="alert">
          <strong>{c.kind === 'diverged' ? 'Divergence warnings — replacement is a deliberate whole-snapshot choice, not a merge:' : 'Note:'}</strong>
          <ul>{c.warnings.map((w, k) => <li key={k}>{w}</li>)}</ul>
        </div>
      )}
      {diff && !diff.empty && <DiffList items={diff.items.filter((i) => i.section !== 'consequences')} />}
      <p className="muted">No automatic merge. Replacing adopts the complete imported snapshot as the applied baseline without adding a history entry.</p>
    </Modal>
  );
}

// ---------------- Create / add / delete ----------------

export function NewProjectDialog(props: { onCreate: (id: string, title: string) => void; onCancel: () => void }) {
  const [title, setTitle] = useState('');
  const [id, setId] = useState('');
  const [touched, setTouched] = useState(false);
  const effectiveId = touched ? id : slugId(title || 'project', 'p');
  const valid = title.trim().length > 0 && title.length <= 120 && ID_PATTERN.test(effectiveId);
  return (
    <Modal
      title="Create project"
      onClose={props.onCancel}
      footer={
        <div className="row">
          <button type="button" className="primary" disabled={!valid} onClick={() => props.onCreate(effectiveId, title.trim())}>Create</button>
          <button type="button" onClick={props.onCancel}>Cancel</button>
        </div>
      }
    >
      <Field label="Project name"><input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field label="Stable project ID" hint="Lowercase letters, digits and '-'. Names do not identify projects; this ID does.">
        <input value={effectiveId} onChange={(e) => { setTouched(true); setId(e.target.value); }} />
      </Field>
      {!ID_PATTERN.test(effectiveId) && <p className="warn">The ID must start with a letter and use only a–z, 0–9 and '-'.</p>}
    </Modal>
  );
}

export function AddNodeDialog(props: { base: Project | null; draft: Project; position: { x: number; y: number }; onAdd: (p: Project, id: string) => void; onCancel: () => void }) {
  const [kind, setKind] = useState<NodeKind>('feature');
  const [title, setTitle] = useState('');
  const [id, setId] = useState('');
  const [touched, setTouched] = useState(false);
  const [issues, setIssues] = useState<Issue[]>([]);
  const taken = useMemo(() => takenNodeIds(props.base, props.draft), [props.base, props.draft]);
  const effectiveId = touched ? id : uniqueIdFrom(title || kind, taken);
  return (
    <Modal
      title="Add node"
      onClose={props.onCancel}
      footer={
        <div className="row">
          <button
            type="button"
            className="primary"
            onClick={() => {
              const r = addNode(props.base, props.draft, { id: effectiveId, kind, title, position: props.position });
              if (!r.ok) setIssues(r.issues);
              else props.onAdd(r.value, effectiveId);
            }}
          >
            Add to draft
          </button>
          <button type="button" onClick={props.onCancel}>Cancel</button>
        </div>
      }
    >
      <Field label="Kind">
        <select value={kind} onChange={(e) => setKind(e.target.value as NodeKind)}>
          {NODE_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
      </Field>
      <Field label="Title"><input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field label="Stable ID (cannot be changed after creation)"><input value={effectiveId} onChange={(e) => { setTouched(true); setId(e.target.value); }} /></Field>
      <p className="muted">{kind === 'group' ? 'Groups are approved containers; their status is derived from their children.' : 'New features and tasks start as proposed / planned.'}</p>
      <IssueList issues={issues} />
    </Modal>
  );
}

export function DeleteNodeDialog(props: { draft: Project; nodeId: string; onConfirm: () => void; onCancel: () => void }) {
  const node = props.draft.nodes.find((n) => n.id === props.nodeId)!;
  const impact = deletionImpact(props.draft, props.nodeId);
  return (
    <ConfirmDialog title={`Delete ${node.kind} “${node.title}”?`} confirmLabel={node.kind === 'group' ? 'Delete group only (children survive)' : 'Delete into draft'} danger onConfirm={props.onConfirm} onCancel={props.onCancel}>
      <p>This change goes into the draft and is listed as destructive in the review. The ID <code>{node.id}</code> will be retired after apply.</p>
      <ul>
        <li>{impact.edges.length} relation(s) removed{impact.edges.length ? `: ${impact.edges.map((e) => `${e.source} ${e.type} ${e.target}`).join('; ')}` : ''}</li>
        <li>{impact.evidence.length} evidence record(s) removed</li>
        <li>{impact.reviews.length} review(s) removed</li>
        {node.kind === 'group' && <li>{impact.children.length} child node(s) remain and become ungrouped. Recursive deletion is not available.</li>}
      </ul>
    </ConfirmDialog>
  );
}

// ---------------- Project details (title, sourceRef, narrative) ----------------

export function ProjectDetailsDialog(props: { draft: ProjectDocument; onSave: (doc: ProjectDocument) => void; onCancel: () => void }) {
  const p = props.draft.project;
  const [title, setTitle] = useState(p.title);
  const [sourceRef, setSourceRef] = useState(p.sourceRef);
  const [prefix, setPrefix] = useState(props.draft.prefix);
  const [suffix, setSuffix] = useState(props.draft.suffix);
  const [issues, setIssues] = useState<Issue[]>([]);
  return (
    <Modal
      title="Project details"
      wide
      onClose={props.onCancel}
      footer={
        <div className="row">
          <button
            type="button"
            className="primary"
            onClick={() => {
              const r = setProjectFields(p, { title, sourceRef });
              if (!r.ok) return setIssues(r.issues);
              props.onSave({ prefix, suffix, project: r.value });
            }}
          >
            Save to draft
          </button>
          <button type="button" onClick={props.onCancel}>Cancel</button>
        </div>
      }
    >
      <p className="muted">Project ID <code>{p.id}</code> (immutable) · revision {p.revision}</p>
      <Field label="Project title"><input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field label="sourceRef — exact code snapshot under review (Git commit or retained label), or “unversioned”" hint="Changing it makes reviews bound to the old reference stale. ProjectGraph cannot detect code changes by itself.">
        <input value={sourceRef} maxLength={200} onChange={(e) => setSourceRef(e.target.value)} />
      </Field>
      <Field label="Narrative before the data block (plain Markdown text, never executed)"><textarea rows={8} value={prefix} onChange={(e) => setPrefix(e.target.value)} /></Field>
      <Field label="Narrative after the data block"><textarea rows={5} value={suffix} onChange={(e) => setSuffix(e.target.value)} /></Field>
      <IssueList issues={issues} />
    </Modal>
  );
}

// ---------------- Handoff / continuation / decision ----------------

export interface HandoffFormValues {
  author: string;
  sessionSummary: string;
  actualWork: string;
  remainingWork: string;
  blockers: string;
  evidenceLinks: string;
  nextAction: string;
}

export function HandoffDialog(props: { selectedTitle: string | null; onDownload: (v: HandoffFormValues) => void; onCancel: () => void }) {
  const [v, setV] = useState<HandoffFormValues>(() => ({ author: getRememberedName(), sessionSummary: '', actualWork: '', remainingWork: '', blockers: '', evidenceLinks: '', nextAction: '' }));
  const set = (k: keyof HandoffFormValues) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });
  return (
    <Modal
      title="Download handoff"
      wide
      onClose={props.onCancel}
      footer={
        <div className="row">
          <button type="button" className="primary" onClick={() => { rememberName(v.author); props.onDownload(v); }}>Download HANDOFF.md</button>
          <button type="button" onClick={props.onCancel}>Cancel</button>
        </div>
      }
    >
      <p className="muted">Uses the applied baseline only. Empty fields are written as “Not supplied”. Selected next task: {props.selectedTitle ?? 'none (select a node first to include it)'}.</p>
      <Field label="Author"><input value={v.author} onChange={set('author')} /></Field>
      <Field label="Session summary"><textarea rows={2} value={v.sessionSummary} onChange={set('sessionSummary')} /></Field>
      <Field label="Work actually completed"><textarea rows={2} value={v.actualWork} onChange={set('actualWork')} /></Field>
      <Field label="Remaining work"><textarea rows={2} value={v.remainingWork} onChange={set('remainingWork')} /></Field>
      <Field label="Blockers"><textarea rows={2} value={v.blockers} onChange={set('blockers')} /></Field>
      <Field label="Evidence references (paths, links)"><textarea rows={2} value={v.evidenceLinks} onChange={set('evidenceLinks')} /></Field>
      <Field label="Exact next action"><textarea rows={2} value={v.nextAction} onChange={set('nextAction')} /></Field>
      <p className="muted">Before replacing <code>.projectgraph/HANDOFF.md</code>, copy the old one to <code>.projectgraph/handoffs/</code>.</p>
    </Modal>
  );
}

export function DecisionDialog(props: { onDownload: (v: { id: string; title: string; decision: string; reason: string; consequences: string; approvedBy: string; supersedes: string }) => void; onCancel: () => void }) {
  const [v, setV] = useState({ id: '', title: '', decision: '', reason: '', consequences: '', approvedBy: '', supersedes: '' });
  const set = (k: keyof typeof v) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });
  return (
    <Modal
      title="Decision entry"
      wide
      onClose={props.onCancel}
      footer={
        <div className="row">
          <button type="button" className="primary" disabled={!v.id.trim() || !v.title.trim() || !v.decision.trim()} onClick={() => props.onDownload(v)}>Download entry</button>
          <button type="button" onClick={props.onCancel}>Cancel</button>
        </div>
      }
    >
      <p className="muted">Produces one Markdown entry to append to the end of <code>.projectgraph/DECISIONS.md</code>. Never edit or delete earlier entries; supersede them.</p>
      <div className="row">
        <Field label="Decision ID (e.g. ADR-007)"><input value={v.id} onChange={set('id')} /></Field>
        <Field label="Supersedes (optional)"><input value={v.supersedes} onChange={set('supersedes')} /></Field>
      </div>
      <Field label="Title"><input value={v.title} onChange={set('title')} /></Field>
      <Field label="Decision"><textarea rows={2} value={v.decision} onChange={set('decision')} /></Field>
      <Field label="Reason"><textarea rows={2} value={v.reason} onChange={set('reason')} /></Field>
      <Field label="Consequences"><textarea rows={2} value={v.consequences} onChange={set('consequences')} /></Field>
      <Field label="Approved by"><input value={v.approvedBy} onChange={set('approvedBy')} /></Field>
    </Modal>
  );
}

export function TextFallbackDialog(props: { filename: string; text: string; error: string; onClose: () => void }) {
  return (
    <Modal title={`Download failed — copy ${props.filename} manually`} wide onClose={props.onClose} footer={<button type="button" onClick={props.onClose}>Close</button>}>
      <p className="warn">The browser refused the download ({props.error}). The project is NOT marked as exported. Select all text below, copy it, and save it as <code>{props.filename}</code>.</p>
      <textarea className="fallback" readOnly rows={20} value={props.text} onFocus={(e) => e.currentTarget.select()} aria-label={`${props.filename} contents`} />
    </Modal>
  );
}
