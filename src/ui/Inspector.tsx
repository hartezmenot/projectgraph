import { useEffect, useMemo, useState } from 'react';
import type { Issue } from '../document/envelope';
import { STATUS_LABEL, type NodeStatus } from '../domain/status';
import { layoutPreviewTiles, previewLinks, STATUS_TILE_COLORS, truncateLabel } from '../platform/groupPreview';
import { nowUtc } from '../domain/revision';
import {
  CONFIDENCES,
  DISCOVERIES,
  EDGE_TYPES,
  IMPLEMENTATIONS,
  SCOPES,
  WORKFLOWS,
  type Confidence,
  type Criterion,
  type Discovery,
  type EdgeType,
  type GraphNode,
  type Implementation,
  type Project,
  type Scope,
  type Workflow,
} from '../domain/types';
import { addEdge, addEvidence, addReview, bindingBlocker, updateNode, verifyCoverage } from '../state/edits';
import { Field, IssueList, StatusBadge } from './common';
import { getRememberedName, rememberName } from '../platform/rememberedName';
import { copyTextToClipboard } from '../platform/clipboard';
import { formatAgentRequest, formatNodeForChat } from '../platform/clipboardText';

export interface InspectorProps {
  base: Project | null;
  draft: Project;
  node: GraphNode;
  status: NodeStatus | undefined;
  markedReviewed: boolean;
  onProject: (p: Project) => void;
  onToggleMarkReviewed: () => void;
  onRequestDelete: () => void;
  onRequestDeleteEdge: (edgeId: string) => void;
  onSelect: (id: string) => void;
  allStatuses?: ReadonlyMap<string, NodeStatus>;
  onSendAgentRequest?: (nodeId: string, text: string) => Promise<string>;
  onApproveGroup?: (groupId: string) => void;
  onApproveNode?: (nodeId: string) => void;
}

interface FormState {
  title: string;
  description: string;
  scope: Scope;
  workflow: Workflow;
  criteria: Criterion[];
  sourcePaths: string;
  x: string;
  y: string;
  implementation: Implementation | '';
  discovery: Discovery | '';
  confidence: Confidence | '';
  inferenceEvidence: string;
  sourceReferences: string;
}

function toForm(n: GraphNode): FormState {
  return {
    title: n.title,
    description: n.description,
    scope: n.scope,
    workflow: n.workflow,
    criteria: n.criteria.map((c) => ({ ...c })),
    sourcePaths: n.sourcePaths.join('\n'),
    x: String(n.position.x),
    y: String(n.position.y),
    implementation: n.implementation ?? '',
    discovery: n.discovery ?? '',
    confidence: n.confidence ?? '',
    inferenceEvidence: (n.inferenceEvidence ?? []).join('\n'),
    sourceReferences: (n.sourceReferences ?? []).map((r) => (r.note ? `${r.path} | ${r.note}` : r.path)).join('\n'),
  };
}

const lines = (s: string) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

export function Inspector(props: InspectorProps) {
  const { node, draft, status } = props;
  const isGroup = node.kind === 'group';
  const [form, setForm] = useState<FormState>(() => toForm(node));
  const [issues, setIssues] = useState<Issue[]>([]);
  const [copyState, setCopyState] = useState('');
  useEffect(() => {
    setForm(toForm(node));
    setIssues([]);
  }, [node]);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));
  const formDirty = JSON.stringify(form) !== JSON.stringify(toForm(node));

  function save() {
    const x = Number(form.x);
    const y = Number(form.y);
    const refs = lines(form.sourceReferences).map((l) => {
      const at = l.indexOf(' | ');
      return at === -1 ? { path: l, note: '' } : { path: l.slice(0, at).trim(), note: l.slice(at + 3).trim() };
    });
    const ie = lines(form.inferenceEvidence);
    const r = updateNode(draft, node.id, {
      title: form.title.trim(),
      description: form.description,
      scope: isGroup ? 'approved' : form.scope,
      workflow: isGroup ? 'planned' : form.workflow,
      criteria: isGroup ? [] : form.criteria.map((c) => ({ id: c.id.trim(), text: c.text.trim() })),
      sourcePaths: isGroup ? [] : lines(form.sourcePaths),
      position: { x, y },
      implementation: isGroup || !form.implementation ? undefined : form.implementation,
      discovery: form.discovery || undefined,
      confidence: form.confidence || undefined,
      inferenceEvidence: ie.length || node.inferenceEvidence ? ie : undefined,
      sourceReferences: refs.length || node.sourceReferences ? refs : undefined,
    });
    if (!r.ok) setIssues(r.issues);
    else {
      setIssues([]);
      props.onProject(r.value);
    }
  }

  function addCriterion() {
    const taken = new Set(form.criteria.map((c) => c.id));
    let k = form.criteria.length + 1;
    while (taken.has(`c${k}`)) k++;
    set('criteria', [...form.criteria, { id: `c${k}`, text: '' }]);
  }
  function moveCriterion(k: number, d: -1 | 1) {
    const c = [...form.criteria];
    const j = k + d;
    if (j < 0 || j >= c.length) return;
    [c[k], c[j]] = [c[j], c[k]];
    set('criteria', c);
  }

  const incident = draft.edges.filter((e) => e.source === node.id || e.target === node.id);
  const titleOf = (id: string) => draft.nodes.find((n) => n.id === id)?.title ?? id;

  return (
    <aside className="inspector" aria-label="Node inspector">
      <div className="insp-head">
        <div className="muted">{node.kind} · <code>{node.id}</code> · version {node.contentVersion}</div>
        <h2>{node.title}</h2>
        {status && <StatusBadge status={status.display} />}
        {!isGroup && <div className="muted">Underlying workflow: {node.workflow} · scope: {node.scope}</div>}
        <div className="row">
          <button
            type="button"
            onClick={async () => {
              const ok = await copyTextToClipboard(formatNodeForChat(draft, node.id, status));
              setCopyState(ok ? 'Copied — paste into your agent chat with your instruction.' : 'Copy failed in this browser — clipboard permission denied.');
            }}
          >
            Copy node for chat
          </button>
          {copyState && <span className="muted" role="status">{copyState}</span>}
        </div>
        <div className="row insp-primary">
          {isGroup ? (
            <button
              type="button"
              className="primary"
              disabled={!props.onApproveGroup || proposedDescendantCount(draft, node.id) === 0}
              onClick={() => props.onApproveGroup?.(node.id)}
            >
              Approve this group{proposedDescendantCount(draft, node.id) > 0 ? ` (${proposedDescendantCount(draft, node.id)})` : ''}
            </button>
          ) : node.scope === 'proposed' ? (
            <button type="button" className="primary" disabled={!props.onApproveNode} onClick={() => props.onApproveNode?.(node.id)}>
              Approve this node
            </button>
          ) : (
            <span className="muted">✓ Scope approved</span>
          )}
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('agent-instruction') as HTMLTextAreaElement | null;
              el?.scrollIntoView({ block: 'center' });
              el?.focus();
            }}
          >
            Ask agent…
          </button>
        </div>
        {status && status.display !== 'verified' && status.reasons.length > 0 && (
          <p className="why" data-testid="why-not-verified">
            <strong>Why not verified yet:</strong> {status.reasons[0]}
          </p>
        )}
        {status && status.reasons.length > 0 && (
          <ul className="reasons">
            {status.reasons.map((r, k) => <li key={k}>{r}</li>)}
          </ul>
        )}
        {isGroup && <GroupPreview node={node} draft={draft} statuses={props.allStatuses} onApproveGroup={props.onApproveGroup} />}
      </div>

      {props.onSendAgentRequest && <AskAgentBox node={node} draft={draft} status={status} onSend={props.onSendAgentRequest} />}

      <form
        className="insp-section"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <h3>Definition</h3>
        <Field label="Title"><input id="inspector-title" value={form.title} maxLength={120} onChange={(e) => set('title', e.target.value)} /></Field>
        <Field label="Description"><textarea rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} /></Field>
        {!isGroup && (
          <div className="row">
            <Field label="Scope">
              <select value={form.scope} onChange={(e) => set('scope', e.target.value as Scope)}>
                {SCOPES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Workflow">
              <select value={form.workflow} onChange={(e) => set('workflow', e.target.value as Workflow)}>
                {WORKFLOWS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </Field>
          </div>
        )}
        {!isGroup && (
          <fieldset className="criteria">
            <legend>Acceptance criteria</legend>
            {form.criteria.length === 0 && <p className="muted">No criteria yet: this node cannot be verified.</p>}
            {form.criteria.map((c, k) => (
              <div className="criterion" key={k}>
                <input aria-label={`Criterion ${k + 1} ID`} className="crit-id" value={c.id} onChange={(e) => set('criteria', form.criteria.map((x, j) => (j === k ? { ...x, id: e.target.value } : x)))} />
                <input aria-label={`Criterion ${k + 1} text`} value={c.text} onChange={(e) => set('criteria', form.criteria.map((x, j) => (j === k ? { ...x, text: e.target.value } : x)))} />
                <button type="button" className="ghost" aria-label={`Move criterion ${k + 1} up`} onClick={() => moveCriterion(k, -1)}>↑</button>
                <button type="button" className="ghost" aria-label={`Move criterion ${k + 1} down`} onClick={() => moveCriterion(k, 1)}>↓</button>
                <button type="button" className="ghost danger" aria-label={`Remove criterion ${k + 1}`} onClick={() => set('criteria', form.criteria.filter((_, j) => j !== k))}>✕</button>
              </div>
            ))}
            <button type="button" onClick={addCriterion}>Add criterion</button>
          </fieldset>
        )}
        {!isGroup && (
          <Field label="Source paths (one per line, relative to repository root)">
            <textarea rows={2} value={form.sourcePaths} onChange={(e) => set('sourcePaths', e.target.value)} />
          </Field>
        )}
        <div className="row">
          <Field label="Position x"><input inputMode="numeric" value={form.x} onChange={(e) => set('x', e.target.value)} /></Field>
          <Field label="Position y"><input inputMode="numeric" value={form.y} onChange={(e) => set('y', e.target.value)} /></Field>
        </div>

        <details className="discovery-details">
          <summary>Discovery metadata — optional, does not affect verification</summary>
          <div className="row">
          {!isGroup && (
            <Field label="Implementation">
              <select value={form.implementation} onChange={(e) => set('implementation', e.target.value as Implementation | '')}>
                <option value="">(not set)</option>
                {IMPLEMENTATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          )}
          <Field label="Discovery basis">
            <select value={form.discovery} onChange={(e) => set('discovery', e.target.value as Discovery | '')}>
              <option value="">(not set)</option>
              {DISCOVERIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Confidence">
            <select value={form.confidence} onChange={(e) => set('confidence', e.target.value as Confidence | '')}>
              <option value="">(not set)</option>
              {CONFIDENCES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Inference evidence (one observation per line)">
          <textarea rows={2} value={form.inferenceEvidence} onChange={(e) => set('inferenceEvidence', e.target.value)} />
        </Field>
        <Field label="Source references (one per line: path | note)">
          <textarea rows={2} value={form.sourceReferences} onChange={(e) => set('sourceReferences', e.target.value)} />
        </Field>
        <p className="muted">
          Last reviewed by a human: {node.lastReviewedAt ?? 'never'}
          {props.markedReviewed && ' · will be set to the apply time'}
        </p>
        </details>
        <IssueList issues={issues} title="Not saved to draft:" />
        <div className="row">
          <button type="submit" className="primary" disabled={!formDirty}>Save to draft</button>
          <button type="button" disabled={!formDirty} onClick={() => { setForm(toForm(node)); setIssues([]); }}>Revert form</button>
          <button type="button" aria-pressed={props.markedReviewed} onClick={props.onToggleMarkReviewed}>
            {props.markedReviewed ? 'Unmark discovery reviewed' : 'Mark discovery reviewed'}
          </button>
        </div>
        {formDirty && <p className="warn">Form has unsaved edits (not yet in the draft).</p>}
      </form>

      <section className="insp-section">
        <h3>Relationships</h3>
        {incident.length === 0 && <p className="muted">None.</p>}
        <ul className="plain">
          {incident.map((e) => (
            <li key={e.id}>
              {e.source === node.id ? 'this' : <button type="button" className="link" onClick={() => props.onSelect(e.source)}>{titleOf(e.source)}</button>}{' '}
              <strong>{e.type === 'depends_on' ? 'depends on' : e.type}</strong>{' '}
              {e.target === node.id ? 'this' : <button type="button" className="link" onClick={() => props.onSelect(e.target)}>{titleOf(e.target)}</button>}{' '}
              <button type="button" className="ghost danger" aria-label={`Delete relation ${e.id}`} onClick={() => props.onRequestDeleteEdge(e.id)}>Delete</button>
            </li>
          ))}
        </ul>
        <RelationForm draft={draft} nodeId={node.id} onProject={props.onProject} />
      </section>

      {!isGroup && <EvidenceSection {...props} />}

      <section className="insp-section">
        <button type="button" className="danger" onClick={props.onRequestDelete}>Delete {node.kind}…</button>
      </section>
    </aside>
  );
}

const ASK_CHIPS = ['Wire this to: ', "Don't recreate existing — connect to: ", 'Split this into smaller tasks: ', 'Change criteria: '];

/**
 * Ask-the-agent box (ADR-033): the selected node is already the context — type the
 * change, send, and it becomes an agent-request file. The agent changes the GRAPH
 * (a proposal) first; nothing is implemented until the human accepts that proposal.
 */
function AskAgentBox({ node, draft, status, onSend }: { node: GraphNode; draft: Project; status?: NodeStatus; onSend: (nodeId: string, text: string) => Promise<string> }) {
  const [instruction, setInstruction] = useState('');
  const [sendState, setSendState] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <section className="insp-section" aria-label="Ask the agent about this node">
      <h3>Ask the agent about this node</h3>
      <p className="muted">
        “{node.title}” ({node.id}) is already picked as context. Write the change you want — the agent updates the graph first and implements nothing until
        you accept its proposal.
      </p>
      <div className="row">
        {ASK_CHIPS.map((chip) => (
          <button key={chip} type="button" onClick={() => setInstruction((v) => (v.endsWith(chip) ? v : v + chip))}>
            {chip.trim()}
          </button>
        ))}
      </div>
      <Field label="Your instruction for the agent">
        <textarea
          id="agent-instruction"
          rows={3}
          placeholder="e.g. Wire this to Backup settings; do not recreate a second dashboard, just connect them."
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
        />
      </Field>
      <div className="row">
        <button
          type="button"
          className="primary"
          disabled={busy || !instruction.trim()}
          onClick={async () => {
            setBusy(true);
            const msg = await onSend(node.id, formatAgentRequest(draft, node.id, instruction, status));
            setSendState(msg);
            setInstruction('');
            setBusy(false);
          }}
        >
          Send to agent
        </button>
        {sendState && (
          <span className="muted" role="status">
            {sendState}
          </span>
        )}
      </div>
    </section>
  );
}

function proposedDescendantCount(p: Project, rootId: string): number {
  const contains = new Map<string, string[]>();
  for (const e of p.edges) if (e.type === 'contains') contains.set(e.source, [...(contains.get(e.source) ?? []), e.target]);
  const seen = new Set<string>();
  const visit = (id: string) => {
    for (const c of contains.get(id) ?? []) {
      if (seen.has(c)) continue;
      seen.add(c);
      visit(c);
    }
  };
  visit(rootId);
  return p.nodes.filter((n) => seen.has(n.id) && n.kind !== 'group' && n.scope === 'proposed').length;
}

/** Lite SVG map of a group's direct children (ADR-030): accurate contents/status, schematic positions. */
function GroupPreview({
  node,
  draft,
  statuses,
  onApproveGroup,
}: {
  node: GraphNode;
  draft: Project;
  statuses?: ReadonlyMap<string, NodeStatus>;
  onApproveGroup?: (groupId: string) => void;
}) {
  const children = draft.edges
    .filter((e) => e.type === 'contains' && e.source === node.id)
    .map((e) => draft.nodes.find((n) => n.id === e.target))
    .filter((n): n is GraphNode => !!n);
  if (children.length === 0) {
    return (
      <section className="insp-section" data-testid="group-preview">
        <h3>Group at a glance</h3>
        <p className="muted">Empty group — no children yet.</p>
      </section>
    );
  }
  const inputs = children.map((ch) => {
    const st = statuses?.get(ch.id);
    const display = st?.display ?? 'planned';
    const detail =
      ch.kind === 'group'
        ? st?.counts
          ? `${st.counts.approvedVerified}/${st.counts.approvedTotal} verified`
          : 'group'
        : `${ch.criteria.length} criteria · ${ch.scope}`;
    return { id: ch.id, title: ch.title, kind: ch.kind, display, detail };
  });
  const layout = layoutPreviewTiles(inputs);
  const links = previewLinks(layout.tiles, draft.edges);
  return (
    <section className="insp-section" data-testid="group-preview">
      <h3>Group at a glance</h3>
      <p className="muted">Direct children with live status; amber dashed = depends on, purple dotted = related. Schematic positions — use the graph for the spatial view.</p>
      {onApproveGroup && (
        <p>
          <button type="button" disabled={proposedDescendantCount(draft, node.id) === 0} onClick={() => onApproveGroup(node.id)}>
            Approve this group's proposed nodes{proposedDescendantCount(draft, node.id) > 0 ? ` (${proposedDescendantCount(draft, node.id)})` : ''}
          </button>{' '}
          <span className="muted">— pick this option by approving its group.</span>
        </p>
      )}
      <svg viewBox={`0 0 ${layout.width} ${layout.height}`} width="100%" role="img" aria-label={`Lite map of group ${node.title}: ${children.length} direct children`}>
        <defs>
          <marker id="pg-arrow-dep" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 z" fill="#b45309" />
          </marker>
          <marker id="pg-arrow-rel" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 z" fill="#7c3aed" />
          </marker>
        </defs>
        {links.map((l) => (
          <path
            key={l.id}
            d={`M ${l.x1} ${l.y1} C ${l.x1} ${l.y1 + 18}, ${l.x2} ${l.y2 - 18}, ${l.x2} ${l.y2}`}
            fill="none"
            stroke={l.type === 'depends_on' ? '#b45309' : '#7c3aed'}
            strokeWidth="1.5"
            strokeDasharray={l.type === 'depends_on' ? '6 4' : '2 4'}
            markerEnd={`url(#pg-arrow-${l.type === 'depends_on' ? 'dep' : 'rel'})`}
          />
        ))}
        {layout.tiles.map((t) => {
          const c = STATUS_TILE_COLORS[t.display];
          return (
            <g key={t.id}>
              <rect x={t.x} y={t.y} width={t.width} height={t.height} rx="6" fill={c.fill} stroke={c.stroke} strokeWidth="1.5" />
              <rect x={t.x} y={t.y} width="6" height={t.height} fill={c.stroke} />
              <text x={t.x + 12} y={t.y + 19} fontSize="12" fontWeight="600" fill="#0f172a">
                {truncateLabel(t.title)}
              </text>
              <text x={t.x + 12} y={t.y + 36} fontSize="10" fill="#475569">
                {truncateLabel(`${t.detail} · ${STATUS_LABEL[t.display]}`, 34)}
              </text>
            </g>
          );
        })}
      </svg>
    </section>
  );
}

function RelationForm({ draft, nodeId, onProject }: { draft: Project; nodeId: string; onProject: (p: Project) => void }) {
  const [type, setType] = useState<EdgeType>('depends_on');
  const [dir, setDir] = useState<'out' | 'in'>('out');
  const [other, setOther] = useState('');
  const [issues, setIssues] = useState<Issue[]>([]);
  const others = draft.nodes.filter((n) => n.id !== nodeId);
  return (
    <form
      className="relation-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!other) return setIssues([{ code: 'semantic', path: '', message: 'Choose the other node.' }]);
        const [s, t] = dir === 'out' ? [nodeId, other] : [other, nodeId];
        const r = addEdge(draft, type, s, t);
        if (!r.ok) setIssues(r.issues);
        else {
          setIssues([]);
          setOther('');
          onProject(r.value);
        }
      }}
    >
      <div className="row">
        <Field label="Direction">
          <select value={dir} onChange={(e) => setDir(e.target.value as 'out' | 'in')}>
            <option value="out">this →</option>
            <option value="in">→ this</option>
          </select>
        </Field>
        <Field label="Relation">
          <select value={type} onChange={(e) => setType(e.target.value as EdgeType)}>
            {EDGE_TYPES.map((t) => <option key={t} value={t}>{t === 'depends_on' ? 'depends on (prerequisite)' : t}</option>)}
          </select>
        </Field>
        <Field label="Other node">
          <select value={other} onChange={(e) => setOther(e.target.value)}>
            <option value="">Choose…</option>
            {others.map((n) => <option key={n.id} value={n.id}>{n.title} ({n.id})</option>)}
          </select>
        </Field>
      </div>
      <IssueList issues={issues} />
      <button type="submit">Add relation</button>
    </form>
  );
}

function EvidenceSection(props: InspectorProps) {
  const { node, draft, base, status } = props;
  const blocker = bindingBlocker(base, draft, node.id);
  const evidence = draft.evidence.filter((e) => e.nodeId === node.id);
  const reviews = draft.reviews.filter((r) => r.nodeId === node.id);
  const baseEvidence = new Set((base?.evidence ?? []).map((e) => e.id));
  const baseReviews = new Set((base?.reviews ?? []).map((r) => r.id));

  return (
    <section className="insp-section">
      <h3>Evidence (recorded from external work)</h3>
      <p className="muted">ProjectGraph does not run tests, open artifacts, or inspect code. Records are immutable once applied; correct them by adding a new record.</p>
      {status && status.criteria.length > 0 && (
        <table className="mini">
          <thead><tr><th>Criterion</th><th>Latest current evidence</th></tr></thead>
          <tbody>
            {status.criteria.map((c) => (
              <tr key={c.criterionId}>
                <td><code>{c.criterionId}</code> {c.text}</td>
                <td>{c.latest ? `${c.latest.result.toUpperCase()} (${c.latest.id})` : 'none at this version/sourceRef'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <ul className="records">
        {evidence.map((e) => (
          <li key={e.id} className={e.result === 'pass' ? 'rec-pass' : 'rec-fail'}>
            <strong>{e.id}</strong> {e.result.toUpperCase()} · {e.method} · v{e.nodeVersion} @ <code>{e.sourceRef}</code> · {e.criterionIds.join(', ')} · {e.recordedAt} by {e.recordedBy}
            {!baseEvidence.has(e.id) && <em> (draft)</em>}
            {(e.nodeVersion !== node.contentVersion || e.sourceRef !== draft.sourceRef) && <em> (historical — not current)</em>}
            <div className="pre">{e.summary}</div>
            {e.artifact && <div>Artifact path (not opened): <code>{e.artifact}</code></div>}
          </li>
        ))}
      </ul>
      {blocker ? <p className="warn">{blocker}</p> : <EvidenceForm {...props} />}

      <h3>Human reviews</h3>
      <ul className="records">
        {reviews.map((r) => (
          <li key={r.id}>
            <strong>{r.id}</strong> {r.decision.toUpperCase()} · v{r.nodeVersion} @ <code>{r.sourceRef}</code> · Recorded reviewer: {r.reviewedBy} · {r.reviewedAt}
            {!baseReviews.has(r.id) && <em> (draft)</em>}
            <div>Evidence: {r.evidenceIds.join(', ') || 'none'}</div>
            <div className="pre">{r.notes}</div>
          </li>
        ))}
      </ul>
      {blocker ? null : <ReviewForm {...props} />}
    </section>
  );
}

function EvidenceForm({ node, draft, base, onProject }: InspectorProps) {
  const [crit, setCrit] = useState<string[]>([]);
  const [result, setResult] = useState<'pass' | 'fail'>('pass');
  const [method, setMethod] = useState<'automated' | 'manual'>('manual');
  const [summary, setSummary] = useState('');
  const [artifact, setArtifact] = useState('');
  const [recordedAt, setRecordedAt] = useState(nowUtc());
  const [recordedBy, setRecordedBy] = useState(() => getRememberedName());
  const [issues, setIssues] = useState<Issue[]>([]);
  if (node.criteria.length === 0) return <p className="muted">Add and apply acceptance criteria before recording evidence.</p>;
  return (
    <form
      className="sub-form"
      onSubmit={(e) => {
        e.preventDefault();
        const r = addEvidence(base, draft, node.id, { criterionIds: crit, result, method, summary, artifact, recordedAt, recordedBy });
        if (!r.ok) setIssues(r.issues);
        else {
          rememberName(recordedBy);
          setIssues([]);
          setSummary('');
          setArtifact('');
          setCrit([]);
          onProject(r.value);
        }
      }}
    >
      <h4>Record evidence</h4>
      <fieldset>
        <legend>Criteria covered</legend>
        {node.criteria.map((c) => (
          <label key={c.id} className="check">
            <input type="checkbox" checked={crit.includes(c.id)} onChange={(e) => setCrit(e.target.checked ? [...crit, c.id] : crit.filter((x) => x !== c.id))} />
            <code>{c.id}</code> {c.text}
          </label>
        ))}
      </fieldset>
      <div className="row">
        <Field label="Result">
          <select value={result} onChange={(e) => setResult(e.target.value as 'pass' | 'fail')}>
            <option value="pass">pass</option>
            <option value="fail">fail</option>
          </select>
        </Field>
        <Field label="Method">
          <select value={method} onChange={(e) => setMethod(e.target.value as 'automated' | 'manual')}>
            <option value="manual">manual</option>
            <option value="automated">automated</option>
          </select>
        </Field>
      </div>
      <Field label="Summary: procedure or command, expected result, actual result, environment">
        <textarea rows={3} placeholder="e.g. Ran npm test — expected all pass; actual: 12/12 passed on commit abc1234 (Arch Linux)" value={summary} onChange={(e) => setSummary(e.target.value)} />
      </Field>
      <Field label="Artifact path (optional, relative; never opened)"><input value={artifact} onChange={(e) => setArtifact(e.target.value)} /></Field>
      <div className="row">
        <Field label="Observed at (UTC)"><input value={recordedAt} onChange={(e) => setRecordedAt(e.target.value)} /></Field>
        <Field label="Recorded by"><input value={recordedBy} onChange={(e) => setRecordedBy(e.target.value)} /></Field>
      </div>
      <p className="muted">Binds to version {node.contentVersion} at sourceRef <code>{draft.sourceRef}</code>.</p>
      <IssueList issues={issues} />
      <button type="submit">Add evidence to draft</button>
    </form>
  );
}

function ReviewForm({ node, draft, base, status, onProject }: InspectorProps) {
  const [decision, setDecision] = useState<'verify' | 'reject'>('verify');
  const [reviewedBy, setReviewedBy] = useState(() => getRememberedName());
  const [notes, setNotes] = useState('');
  const [inspected, setInspected] = useState(false);
  const [issues, setIssues] = useState<Issue[]>([]);
  const coverage = useMemo(() => verifyCoverage(draft, node.id), [draft, node.id]);
  if (node.criteria.length === 0) return null;
  return (
    <form
      className="sub-form"
      onSubmit={(e) => {
        e.preventDefault();
        const r = addReview(base, draft, node.id, { decision, reviewedBy, notes, inspected, reviewedAt: nowUtc() });
        if (!r.ok) setIssues(r.issues);
        else {
          rememberName(reviewedBy);
          setIssues([]);
          setNotes('');
          setInspected(false);
          onProject(r.value);
        }
      }}
    >
      <h4>Record a human review</h4>
      <Field label="Decision">
        <select value={decision} onChange={(e) => setDecision(e.target.value as 'verify' | 'reject')}>
          <option value="verify">verify — evidence meets the criteria</option>
          <option value="reject">reject — evidence is insufficient</option>
        </select>
      </Field>
      {decision === 'verify' && (
        <p className={coverage.problem ? 'warn' : 'muted'}>
          {coverage.problem ? `Cannot verify: ${coverage.problem}` : `Will cite latest evidence: ${coverage.evidenceIds.join(', ')}.`}
        </p>
      )}
      {decision === 'verify' && status && status.blockers.length > 0 && (
        <p className="warn">Prerequisites not verified ({status.blockers.join(', ')}): the node will stay Blocked after this review.</p>
      )}
      <Field label="Your name (reviewer)"><input value={reviewedBy} onChange={(e) => setReviewedBy(e.target.value)} /></Field>
      <Field label={decision === 'reject' ? 'Reason for rejection' : 'Review notes'}><textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      <label className="check">
        <input type="checkbox" checked={inspected} onChange={(e) => setInspected(e.target.checked)} /> I inspected these criteria and evidence.
      </label>
      <IssueList issues={issues} />
      <button type="submit" disabled={decision === 'verify' && !!coverage.problem}>Add review to draft</button>
    </form>
  );
}
