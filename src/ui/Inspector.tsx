import { useEffect, useMemo, useState } from 'react';
import type { Issue } from '../document/envelope';
import type { NodeStatus } from '../domain/status';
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
        {status && status.reasons.length > 0 && (
          <ul className="reasons">
            {status.reasons.map((r, k) => <li key={k}>{r}</li>)}
          </ul>
        )}
      </div>

      <form
        className="insp-section"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <h3>Definition</h3>
        <Field label="Title"><input value={form.title} maxLength={120} onChange={(e) => set('title', e.target.value)} /></Field>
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

        <h3>Discovery (does not affect verification)</h3>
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
  const [recordedBy, setRecordedBy] = useState('');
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
        <textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} />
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
  const [reviewedBy, setReviewedBy] = useState('');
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
