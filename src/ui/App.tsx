import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type Dispatch } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import sampleText from '../../examples/sample-project/.projectgraph/PROJECT.md?raw';
import { serializeDocument, utf8ByteLength, type Issue } from '../document/envelope';
import { createContinuationSnapshot, createDecisionEntry, createHandoff } from '../document/handoff';
import { loadDocumentBytes, loadDocumentText } from '../document/load';
import { compareCandidate, type CandidateComparison } from '../domain/compare';
import { emptyShellFor, reviewProposal, type ProposalReview } from '../domain/proposal';
import { nowUtc } from '../domain/revision';
import { deriveStatuses, projectCounts, STATUS_ICON, STATUS_LABEL, type DisplayStatus } from '../domain/status';
import { LIMITS, type EdgeType, type Project, type ProjectDocument, type Viewport } from '../domain/types';
import { downloadText, installUnloadWarning, readFileBytes } from '../platform/files';
import { addEdge, deleteEdge, deleteNode, freePosition, moveNode } from '../state/edits';
import { hasUnexportedWork, initialState, isDirty, newProjectDocument, reducer, type Action, type AppState } from '../state/store';
import { IssueList, issueHeadline, Modal, Field } from './common';
import {
  AddNodeDialog,
  ConfirmDialog,
  DecisionDialog,
  DeleteNodeDialog,
  HandoffDialog,
  ImportCompareDialog,
  NewProjectDialog,
  ProjectDetailsDialog,
  ProposalDialog,
  ReviewDialog,
  TextFallbackDialog,
} from './Dialogs';
import { GraphView, useGraphControls } from './GraphView';
import { Inspector } from './Inspector';
import { FilterBar, ListView, visibleNodeIds, type Filters } from './ListView';

type DialogState =
  | { kind: 'none' }
  | { kind: 'new' }
  | { kind: 'add-node' }
  | { kind: 'review' }
  | { kind: 'discard-confirm' }
  | { kind: 'delete-node'; nodeId: string }
  | { kind: 'delete-edge'; edgeId: string }
  | { kind: 'details' }
  | { kind: 'handoff' }
  | { kind: 'decision' }
  | { kind: 'draft-blocks'; purpose: string }
  | { kind: 'unexported'; purpose: string; proceed: () => void }
  | { kind: 'import-compare'; candidate: ProjectDocument; comparison: CandidateComparison }
  | { kind: 'proposal'; proposal: ProjectDocument; review: ProposalReview; base: ProjectDocument; draft: ProjectDocument; firstAdoption: boolean }
  | { kind: 'fallback'; filename: string; text: string; error: string };

const SAMPLE_NOTICE = 'Illustrative planning data — no implementation verified.';

export function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const stateRef = useRef(state);
  stateRef.current = state;
  const [dialog, setDialog] = useState<DialogState>({ kind: 'none' });
  const [loadError, setLoadError] = useState<{ file: string; issues: Issue[] } | null>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const proposalInput = useRef<HTMLInputElement>(null);

  useEffect(() => installUnloadWarning(() => hasUnexportedWork(stateRef.current)), []);

  const dirty = isDirty(state);
  const close = () => setDialog({ kind: 'none' });

  // ---------- guarded actions ----------
  const guardUnexported = (purpose: string, proceed: () => void) => {
    if (isDirty(stateRef.current)) return setDialog({ kind: 'draft-blocks', purpose });
    if (hasUnexportedWork(stateRef.current)) return setDialog({ kind: 'unexported', purpose, proceed });
    proceed();
  };

  const exportProject = useCallback((doc: ProjectDocument, onDone?: () => void) => {
    const text = serializeDocument(doc.prefix, doc.suffix, doc.project);
    if (utf8ByteLength(text) > LIMITS.maxBytes) {
      setLoadError({ file: 'PROJECT.md', issues: [{ code: 'size', path: '', message: 'The document exceeds 2 MiB and cannot be exported.' }] });
      return;
    }
    const r = downloadText('PROJECT.md', text);
    if (!r.ok) {
      setDialog({ kind: 'fallback', filename: 'PROJECT.md', text, error: r.error });
      return;
    }
    dispatch({ type: 'export-requested' });
    onDone?.();
  }, []);

  const onDownloadProject = () => {
    if (!state.base) return;
    if (dirty) return setDialog({ kind: 'draft-blocks', purpose: 'download PROJECT.md' });
    exportProject(state.base);
  };

  async function onImportFile(file: File) {
    setLoadError(null);
    const bytes = await readFileBytes(file);
    const r = loadDocumentBytes(bytes);
    if (!r.ok) {
      setLoadError({ file: file.name, issues: r.issues });
      return;
    }
    const s = stateRef.current;
    if (!s.base) {
      dispatch({ type: 'load', doc: r.value, exportState: 'from-file', notice: `Opened ${file.name} (revision ${r.value.project.revision}).` });
      return;
    }
    if (isDirty(s)) return setDialog({ kind: 'draft-blocks', purpose: 'import another file' });
    const comparison = compareCandidate(s.base, r.value);
    if (comparison.kind === 'same') {
      dispatch({ type: 'notice', notice: `${file.name} is identical to the open project. Nothing changed.` });
      return;
    }
    setDialog({ kind: 'import-compare', candidate: r.value, comparison });
  }

  async function onProposalFile(file: File) {
    setLoadError(null);
    const bytes = await readFileBytes(file);
    const r = loadDocumentBytes(bytes);
    if (!r.ok) {
      setLoadError({ file: file.name, issues: r.issues });
      return;
    }
    const s = stateRef.current;
    const firstAdoption = !s.base;
    const base = s.base ?? emptyShellFor(r.value.project);
    const draft = s.draft ?? base;
    const rv = reviewProposal(base, draft, r.value);
    if (!rv.ok) {
      setLoadError({ file: file.name, issues: rv.issues });
      return;
    }
    setDialog({ kind: 'proposal', proposal: r.value, review: rv.value, base, draft, firstAdoption });
  }

  const loadSample = () => {
    const r = loadDocumentText(sampleText);
    if (!r.ok) return setLoadError({ file: 'sample', issues: r.issues });
    dispatch({ type: 'load', doc: r.value, exportState: 'from-file', notice: SAMPLE_NOTICE });
  };

  // ---------- keyboard: Delete selected node (never while typing) ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Delete') return;
      const t = e.target as HTMLElement | null;
      if (t && (t.closest('input, textarea, select, [contenteditable="true"]') || t.closest('[role="dialog"]'))) return;
      const s = stateRef.current;
      if (s.selectedId && s.draft?.project.nodes.some((n) => n.id === s.selectedId)) setDialog({ kind: 'delete-node', nodeId: s.selectedId });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const hidden = (
    <>
      <input ref={importInput} type="file" accept=".md,text/markdown,text/plain" hidden data-testid="import-input" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void onImportFile(f); }} />
      <input ref={proposalInput} type="file" accept=".md,text/markdown,text/plain" hidden data-testid="proposal-input" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void onProposalFile(f); }} />
    </>
  );

  const dialogs = (
    <Dialogs
      dialog={dialog}
      setDialog={setDialog}
      close={close}
      state={state}
      dispatch={dispatch}
      exportProject={exportProject}
    />
  );

  if (!state.base || !state.draft) {
    return (
      <div className="app start">
        {hidden}
        <main className="start-screen">
          <h1>ProjectGraph</h1>
          <p>Offline editor for a portable Markdown project blueprint. Nothing leaves this file; nothing is saved to your project folder until you download it.</p>
          {loadError && <LoadError error={loadError} onDismiss={() => setLoadError(null)} />}
          <div className="start-actions">
            <button type="button" className="primary" onClick={() => setDialog({ kind: 'new' })}>Create project</button>
            <button type="button" onClick={() => importInput.current?.click()}>Import PROJECT.md</button>
            <button type="button" onClick={() => proposalInput.current?.click()}>Review proposal (adopt existing project)…</button>
            <button type="button" onClick={loadSample}>Load sample</button>
          </div>
          <p className="muted">Sample: {SAMPLE_NOTICE}</p>
          <p className="muted">To adopt an existing repository, ask your coding agent to follow the ProjectGraph skill's Adopt workflow, then review <code>.projectgraph/proposals/PROJECT.proposed.md</code> here.</p>
        </main>
        {dialogs}
      </div>
    );
  }

  return (
    <ReactFlowProvider key={state.loadCounter}>
      {hidden}
      <Workspace
        state={state}
        dispatch={dispatch}
        dirty={dirty}
        setDialog={setDialog}
        loadError={loadError}
        clearLoadError={() => setLoadError(null)}
        onImport={() => importInput.current?.click()}
        onProposal={() => proposalInput.current?.click()}
        onNew={() => guardUnexported('create a new project', () => setDialog({ kind: 'new' }))}
        onSample={() => guardUnexported('load the sample', loadSample)}
        onCloseProject={() => guardUnexported('close the project', () => dispatch({ type: 'close' }))}
        onDownloadProject={onDownloadProject}
      />
      {dialogs}
    </ReactFlowProvider>
  );
}

function LoadError({ error, onDismiss }: { error: { file: string; issues: Issue[] }; onDismiss: () => void }) {
  return (
    <div className="load-error" role="alert">
      <strong>{issueHeadline(error.issues)} — {error.file} was not loaded. The open project (if any) is unchanged.</strong>
      <IssueList issues={error.issues} />
      <button type="button" onClick={onDismiss}>Dismiss</button>
    </div>
  );
}

// ---------------- workspace ----------------

interface WorkspaceProps {
  state: AppState;
  dispatch: Dispatch<Action>;
  dirty: boolean;
  setDialog: (d: DialogState) => void;
  loadError: { file: string; issues: Issue[] } | null;
  clearLoadError: () => void;
  onImport: () => void;
  onProposal: () => void;
  onNew: () => void;
  onSample: () => void;
  onCloseProject: () => void;
  onDownloadProject: () => void;
}

function Workspace(props: WorkspaceProps) {
  const { state, dispatch, dirty, setDialog } = props;
  const base = state.base!;
  const draft = state.draft!;
  const p = draft.project;
  const statuses = useMemo(() => deriveStatuses(p), [p]);
  const counts = useMemo(() => projectCounts(p, statuses), [p, statuses]);
  const [filters, setFilters] = useState<Filters>({ search: '', scope: 'all', status: 'all' });
  const [view, setView] = useState<'graph' | 'list'>('graph');
  const [connectType, setConnectType] = useState<EdgeType>('depends_on');
  const [edgeId, setEdgeId] = useState<string | null>(null);
  const [edgeError, setEdgeError] = useState<Issue[]>([]);
  const [viewportOpen, setViewportOpen] = useState(false);
  const visible = useMemo(() => visibleNodeIds(p, statuses, filters), [p, statuses, filters]);
  const onViewport = useCallback((v: Viewport) => dispatch({ type: 'set-viewport', viewport: v }), [dispatch]);
  const controls = useGraphControls(visible, onViewport);
  const selected = p.nodes.find((n) => n.id === state.selectedId) ?? null;
  const setProject = (proj: Project) => dispatch({ type: 'set-project', project: proj });
  const onSelect = useCallback((id: string | null) => dispatch({ type: 'select', id }), [dispatch]);

  const exportLabel = dirty ? 'Draft changes' : state.exportState === 'unexported' ? 'Applied — not yet exported' : state.exportState === 'requested' ? 'Download requested' : 'Matches imported file';

  return (
    <div className="app">
      <header className="topbar">
        <div className="proj">
          <strong>{p.title}</strong> <span className="muted">rev {base.project.revision} · sourceRef <code>{p.sourceRef}</code></span>
          <span className={`state-pill ${dirty ? 'dirty' : state.exportState}`} data-testid="doc-state">{exportLabel}</span>
        </div>
        <nav className="actions" aria-label="Project actions">
          <button type="button" onClick={props.onNew}>New</button>
          <button type="button" onClick={props.onImport}>Import/reload</button>
          <button type="button" onClick={props.onProposal}>Review proposal…</button>
          <button type="button" onClick={() => setDialog({ kind: 'details' })}>Project details</button>
          <button type="button" className={dirty ? 'primary' : ''} onClick={() => setDialog({ kind: 'review' })} disabled={!dirty}>Review changes</button>
          <button type="button" onClick={props.onDownloadProject}>Download PROJECT.md</button>
          <button type="button" onClick={() => setDialog({ kind: 'handoff' })}>Download handoff</button>
          <button type="button" onClick={() => {
            const at = nowUtc();
            const text = createContinuationSnapshot(base, deriveStatuses(base.project), at);
            const r = downloadText('CONTINUATION.proposed.md', text);
            if (!r.ok) setDialog({ kind: 'fallback', filename: 'CONTINUATION.proposed.md', text, error: r.error });
          }}>Continuation snapshot</button>
          <button type="button" onClick={() => setDialog({ kind: 'decision' })}>Decision entry</button>
          <button type="button" onClick={props.onCloseProject}>Close</button>
        </nav>
        <p className="hint">Keep the downloaded Markdown file; this editor does not save into your project folder.</p>
      </header>
      {state.notice && (
        <div className="notice" role="status">
          {state.notice} <button type="button" className="ghost" aria-label="Dismiss notice" onClick={() => dispatch({ type: 'notice', notice: null })}>✕</button>
        </div>
      )}
      {props.loadError && <LoadError error={props.loadError} onDismiss={props.clearLoadError} />}

      <div className="toolbar">
        <FilterBar filters={filters} onChange={setFilters} />
        <div className="row">
          <button type="button" onClick={() => setDialog({ kind: 'add-node' })}>Add node</button>
          <label>
            Drag-connect as{' '}
            <select value={connectType} onChange={(e) => setConnectType(e.target.value as EdgeType)}>
              <option value="depends_on">depends on</option>
              <option value="contains">contains</option>
              <option value="related">related</option>
            </select>
          </label>
          <button type="button" aria-pressed={view === 'list'} onClick={() => setView(view === 'graph' ? 'list' : 'graph')}>{view === 'graph' ? 'Show list' : 'Show graph'}</button>
          {view === 'graph' && (
            <>
              <button type="button" aria-label="Zoom in" onClick={() => void controls.zoomIn()}>＋</button>
              <button type="button" aria-label="Zoom out" onClick={() => void controls.zoomOut()}>－</button>
              <button type="button" onClick={() => void controls.fit()}>Fit</button>
              <button type="button" onClick={() => setViewportOpen(true)}>View…</button>
            </>
          )}
        </div>
      </div>

      <div className="main">
        <div className="canvas">
          {view === 'graph' ? (
            <GraphView
              project={p}
              statuses={statuses}
              visibleIds={visible}
              selectedId={state.selectedId}
              connectType={connectType}
              onSelect={onSelect}
              onMove={(moves) => {
                let next = p;
                for (const m of moves) next = moveNode(next, m.id, m.x, m.y);
                setProject(next);
              }}
              onViewport={onViewport}
              onConnect={(type, s, t) => {
                const r = addEdge(p, type, s, t);
                if (!r.ok) setEdgeError(r.issues);
                else {
                  setEdgeError([]);
                  setProject(r.value);
                }
              }}
              selectedEdgeId={edgeId}
              onEdgeSelect={setEdgeId}
            />
          ) : (
            <ListView project={p} statuses={statuses} visible={visible} selectedId={state.selectedId} onSelect={(id) => onSelect(id)} />
          )}
          {p.nodes.length === 0 && <div className="empty-canvas">No nodes yet. Use “Add node” to create a group, feature or task.</div>}
          {edgeError.length > 0 && (
            <div className="float-error"><IssueList issues={edgeError} title="Relation not added:" /><button type="button" onClick={() => setEdgeError([])}>OK</button></div>
          )}
          {edgeId && p.edges.some((e) => e.id === edgeId) && (
            <div className="edge-panel">
              Selected relation <code>{edgeId}</code>{' '}
              <button type="button" className="danger" onClick={() => setDialog({ kind: 'delete-edge', edgeId })}>Delete relation…</button>
              <button type="button" className="ghost" onClick={() => setEdgeId(null)}>✕</button>
            </div>
          )}
        </div>
        {selected ? (
          <Inspector
            key={selected.id}
            base={base.project}
            draft={p}
            node={selected}
            status={statuses.get(selected.id)}
            markedReviewed={state.markReviewed.has(selected.id)}
            onProject={setProject}
            onToggleMarkReviewed={() => dispatch({ type: 'toggle-mark-reviewed', nodeId: selected.id })}
            onRequestDelete={() => setDialog({ kind: 'delete-node', nodeId: selected.id })}
            onRequestDeleteEdge={(id) => setDialog({ kind: 'delete-edge', edgeId: id })}
            onSelect={(id) => onSelect(id)}
          />
        ) : (
          <aside className="inspector empty">
            <p>Select a node in the graph or list to inspect and edit it.</p>
            <p className="muted">Groups show derived coverage; features and tasks carry criteria, evidence and human reviews.</p>
          </aside>
        )}
      </div>

      <footer className="footer">
        <span>Leaves {counts.leaves} (ungrouped {counts.ungrouped})</span>
        <span>Approved {counts.approvedTotal} · verified {counts.approvedVerified}</span>
        <span>Proposed {counts.proposed} · deferred {counts.deferred}</span>
        <span className="legend" aria-label="Status legend">
          {(['verified', 'failed', 'blocked', 'needs_review', 'in_progress', 'planned', 'proposed', 'deferred'] as DisplayStatus[]).map((s) => (
            <span key={s} className={`badge status-${s}`}>{STATUS_ICON[s]} {STATUS_LABEL[s]} {counts.byStatus[s]}</span>
          ))}
          <span className="badge uncertain-legend">┄ inferred / low confidence</span>
        </span>
      </footer>
      {viewportOpen && <ViewportDialog current={p.viewport} setViewport={controls.setViewport} onClose={() => setViewportOpen(false)} />}
    </div>
  );
}

function ViewportDialog({ current, setViewport, onClose }: { current: Viewport; setViewport: (v: Viewport) => Promise<void>; onClose: () => void }) {
  const [x, setX] = useState(String(current.x));
  const [y, setY] = useState(String(current.y));
  const [zoom, setZoom] = useState(String(current.zoom));
  const valid = [x, y, zoom].every((s) => s.trim() !== '' && Number.isFinite(Number(s))) && Number(zoom) >= 0.1 && Number(zoom) <= 4;
  return (
    <Modal
      title="Set view"
      onClose={onClose}
      footer={
        <div className="row">
          <button type="button" className="primary" disabled={!valid} onClick={() => { void setViewport({ x: Number(x), y: Number(y), zoom: Number(zoom) }); onClose(); }}>Apply view to draft</button>
          <button type="button" onClick={onClose}>Cancel</button>
        </div>
      }
    >
      <div className="row">
        <Field label="x"><input value={x} onChange={(e) => setX(e.target.value)} /></Field>
        <Field label="y"><input value={y} onChange={(e) => setY(e.target.value)} /></Field>
        <Field label="zoom (0.1–4)"><input value={zoom} onChange={(e) => setZoom(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

// ---------------- dialog host ----------------

function Dialogs(props: {
  dialog: DialogState;
  setDialog: (d: DialogState) => void;
  close: () => void;
  state: WorkspaceProps['state'];
  dispatch: WorkspaceProps['dispatch'];
  exportProject: (doc: ProjectDocument, onDone?: () => void) => void;
}) {
  const { dialog, close, state, dispatch, setDialog } = props;
  const base = state.base;
  const draft = state.draft;

  switch (dialog.kind) {
    case 'none':
      return null;
    case 'new':
      return (
        <NewProjectDialog
          onCancel={close}
          onCreate={(id, title) => {
            dispatch({ type: 'load', doc: newProjectDocument(id, title), exportState: 'unexported', notice: `Created ${title} (revision 0). Download PROJECT.md to keep it.` });
            close();
          }}
        />
      );
    case 'add-node': {
      if (!draft) return null;
      const vp = draft.project.viewport;
      const pos = freePosition(draft.project, { x: (-vp.x + 320) / vp.zoom, y: (-vp.y + 200) / vp.zoom });
      return (
        <AddNodeDialog
          base={base?.project ?? null}
          draft={draft.project}
          position={pos}
          onCancel={close}
          onAdd={(p, id) => {
            dispatch({ type: 'set-project', project: p });
            dispatch({ type: 'select', id });
            close();
          }}
        />
      );
    }
    case 'review':
      if (!base || !draft) return null;
      return (
        <ReviewDialog
          base={base}
          draft={draft}
          markReviewed={state.markReviewed}
          onCancel={close}
          onDiscard={() => setDialog({ kind: 'discard-confirm' })}
          onApplied={(doc) => {
            dispatch({ type: 'applied', doc });
            close();
          }}
        />
      );
    case 'discard-confirm':
      return (
        <ConfirmDialog title="Discard all draft changes?" confirmLabel="Discard draft" danger onCancel={() => setDialog({ kind: 'review' })} onConfirm={() => { dispatch({ type: 'discard' }); close(); }}>
          <p>The draft returns to the applied baseline (revision {base?.project.revision}). This cannot be undone.</p>
        </ConfirmDialog>
      );
    case 'delete-node':
      if (!draft) return null;
      return (
        <DeleteNodeDialog
          draft={draft.project}
          nodeId={dialog.nodeId}
          onCancel={close}
          onConfirm={() => {
            const r = deleteNode(draft.project, dialog.nodeId);
            if (r.ok) {
              dispatch({ type: 'set-project', project: r.value });
              dispatch({ type: 'select', id: null });
            } else dispatch({ type: 'notice', notice: r.issues.map((i) => i.message).join(' ') });
            close();
          }}
        />
      );
    case 'delete-edge': {
      if (!draft) return null;
      const e = draft.project.edges.find((x) => x.id === dialog.edgeId);
      if (!e) return null;
      return (
        <ConfirmDialog
          title="Delete relation?"
          confirmLabel="Delete into draft"
          danger
          onCancel={close}
          onConfirm={() => {
            const r = deleteEdge(draft.project, e.id);
            if (r.ok) dispatch({ type: 'set-project', project: r.value });
            close();
          }}
        >
          <p><code>{e.source}</code> {e.type} <code>{e.target}</code></p>
          {e.type === 'depends_on' && <p className="warn">Removing a prerequisite changes “{e.source}”'s definition: its contentVersion increments on apply and its current evidence/review become stale.</p>}
          {e.type === 'contains' && <p className="muted">The child becomes ungrouped. Group coverage counts change.</p>}
        </ConfirmDialog>
      );
    }
    case 'details':
      if (!draft) return null;
      return <ProjectDetailsDialog draft={draft} onCancel={close} onSave={(doc) => { dispatch({ type: 'set-draft', draft: doc }); close(); }} />;
    case 'handoff':
      if (!base) return null;
      return (
        <HandoffDialog
          selectedTitle={base.project.nodes.find((n) => n.id === state.selectedId)?.title ?? null}
          onCancel={close}
          onDownload={(v) => {
            const text = createHandoff(base, deriveStatuses(base.project), { ...v, selectedNodeId: base.project.nodes.some((n) => n.id === state.selectedId) ? state.selectedId : null }, nowUtc());
            const r = downloadText('HANDOFF.md', text);
            if (!r.ok) setDialog({ kind: 'fallback', filename: 'HANDOFF.md', text, error: r.error });
            else {
              dispatch({ type: 'notice', notice: 'Handoff download requested. Archive the previous HANDOFF.md to .projectgraph/handoffs/ before replacing it.' });
              close();
            }
          }}
        />
      );
    case 'decision':
      return (
        <DecisionDialog
          onCancel={close}
          onDownload={(v) => {
            const text = createDecisionEntry(v, nowUtc());
            const name = `DECISION-${v.id.replace(/[^A-Za-z0-9-]+/g, '-')}.md`;
            const r = downloadText(name, text);
            if (!r.ok) setDialog({ kind: 'fallback', filename: name, text, error: r.error });
            else {
              dispatch({ type: 'notice', notice: `${name} download requested. Append it to the end of .projectgraph/DECISIONS.md.` });
              close();
            }
          }}
        />
      );
    case 'draft-blocks':
      return (
        <Modal
          title="You have unapplied draft changes"
          onClose={close}
          footer={
            <div className="row">
              <button type="button" className="primary" onClick={() => setDialog({ kind: 'review' })}>Review changes</button>
              <button type="button" onClick={close}>Cancel</button>
            </div>
          }
        >
          <p>To {dialog.purpose}, first review and apply the draft, or discard it from the review screen. Drafts are never included silently.</p>
        </Modal>
      );
    case 'unexported':
      return (
        <Modal
          title="Applied changes have not been downloaded"
          onClose={close}
          footer={
            <div className="row">
              <button type="button" className="primary" onClick={() => base && props.exportProject(base, close)}>Download PROJECT.md</button>
              <button type="button" className="danger" onClick={() => { close(); dialog.proceed(); }}>Discard and {dialog.purpose}</button>
              <button type="button" onClick={close}>Cancel</button>
            </div>
          }
        >
          <p>The open project (revision {base?.project.revision}) has applied changes that exist only in this browser tab. Download it first, or explicitly discard it to {dialog.purpose}.</p>
        </Modal>
      );
    case 'import-compare':
      if (!base) return null;
      return (
        <ImportCompareDialog
          base={base}
          candidate={dialog.candidate}
          comparison={dialog.comparison}
          unexported={state.exportState === 'unexported'}
          onCancel={close}
          onDownloadFirst={() => props.exportProject(base)}
          onReplace={() => {
            dispatch({ type: 'load', doc: dialog.candidate, exportState: 'from-file', notice: `Replaced with imported revision ${dialog.candidate.project.revision}.` });
            close();
          }}
        />
      );
    case 'proposal':
      return (
        <ProposalDialog
          draft={dialog.draft}
          proposal={dialog.proposal}
          review={dialog.review}
          firstAdoption={dialog.firstAdoption}
          onCancel={close}
          onAccept={(next) => {
            if (dialog.firstAdoption) {
              dispatch({ type: 'load-with-draft', base: dialog.base, draft: next, exportState: 'unexported', notice: 'Proposal items added to a new draft. Review changes and apply to create revision 1.' });
            } else {
              dispatch({ type: 'set-draft', draft: next });
              dispatch({ type: 'notice', notice: 'Selected proposal items were added to the draft. Review changes to apply them.' });
            }
            close();
          }}
        />
      );
    case 'fallback':
      return <TextFallbackDialog filename={dialog.filename} text={dialog.text} error={dialog.error} onClose={close} />;
    default:
      return null;
  }
}
