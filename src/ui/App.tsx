import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type Dispatch } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import sampleText from '../../examples/sample-project/.projectgraph/PROJECT.md?raw';
import { serializeDocument, utf8ByteLength, type Issue } from '../document/envelope';
import { createContinuationSnapshot, createDecisionEntry, createHandoff } from '../document/handoff';
import { loadDocumentBytes, loadDocumentText } from '../document/load';
import { compareCandidate, documentsEqual, type CandidateComparison } from '../domain/compare';
import { emptyShellFor, reviewProposal, type ProposalReview } from '../domain/proposal';
import { nowUtc } from '../domain/revision';
import { deriveStatuses, projectCounts, STATUS_ICON, STATUS_LABEL, type DisplayStatus } from '../domain/status';
import { LIMITS, type EdgeType, type Project, type ProjectDocument, type Viewport } from '../domain/types';
import { downloadText, installUnloadWarning, readFileBytes } from '../platform/files';
import { readEmbeddedActivityText, readEmbeddedMeta, readEmbeddedProjectText } from '../platform/embedded';
import { hasActivity, parseAgentActivity, type AgentActivity } from '../platform/agentActivity';
import { diffNewKeys, isProposalPath, pickDroppedFile, proposalKey, proposalQueueIndices } from '../platform/dropFiles';
import { copyTextToClipboard } from '../platform/clipboard';
import { formatBrainstormRequest, formatNodeForChat } from '../platform/clipboardText';
import { previewsInProject } from '../platform/screenPreview';
import { appendDecisionNote, isOptionApproved, optionGroupsOf } from '../platform/options';
import { addEdge, approveProposedDescendants, approveProposedLeaves, deleteEdge, deleteNode, freePosition, moveNode, proposedLeaves, updateNode } from '../state/edits';
import { hasUnexportedWork, initialState, isDirty, newProjectDocument, reducer, type Action, type AppState } from '../state/store';
import { IssueList, issueHeadline, Modal, Field } from './common';
import {
  AddNodeDialog,
  ApproveAllDialog,
  ConfirmDialog,
  DecisionDialog,
  DeleteNodeDialog,
  HandoffDialog,
  ImportCompareDialog,
  NewProjectDialog,
  ProjectDetailsDialog,
  ProposalDialog,
  ReviewDialog,
  AgentNoteDialog,
  OptionsDialog,
  ScreenPreviewDialog,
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
  | { kind: 'approve-all' }
  | { kind: 'screen-preview' }
  | { kind: 'options' }
  | { kind: 'agent-note'; mode: 'standalone' }
  | { kind: 'agent-note'; mode: 'approval'; groupIds: string[]; notes: Record<string, string> }
  | {
      kind: 'proposal';
      proposal: ProjectDocument;
      proposalName: string;
      currentFile: CollectedFile;
      review: ProposalReview;
      base: ProjectDocument;
      draft: ProjectDocument;
      firstAdoption: boolean;
      queue: CollectedFile[];
      proposalNumber: number;
      proposalTotal: number;
    }
  | { kind: 'fallback'; filename: string; text: string; error: string };

const SAMPLE_NOTICE = 'Illustrative planning data — no implementation verified.';

// Openable copy (ADR-027): if this file carries an embedded PROJECT.md snapshot,
// open it directly for checking — no import step. Computed once; the stock file
// embeds "null" and starts empty as before.
const embeddedText = readEmbeddedProjectText();
const embeddedLoad = embeddedText ? loadDocumentText(embeddedText) : null;
const embeddedMeta = readEmbeddedMeta();
const embeddedActivityText = readEmbeddedActivityText();
const embeddedActivity: AgentActivity | null = embeddedActivityText ? parseAgentActivity(embeddedActivityText) : null;

function initialAppState(): AppState {
  if (embeddedLoad?.ok) {
    return {
      ...initialState,
      base: embeddedLoad.value,
      draft: embeddedLoad.value,
      embedded: true,
      // The persistent embedded banner (Workspace) explains the snapshot; no duplicate notice.
    };
  }
  return initialState;
}

const MAX_DROPPED_FILES = 500;

interface CollectedFile {
  file: File;
  relativePath: string;
}

/** Build-output/VCS directories skipped when expanding a dropped or picked folder. */
const SKIP_DIR_NAMES = new Set(['target', 'node_modules', '.git', 'dist', 'build']);

/** Finds the proposals/ directory under a picked root (root | .projectgraph | .projectgraph/proposals). */
async function findProposalsDirHandle(root: unknown): Promise<unknown> {
  const asDir = (h: unknown): { name?: string; getDirectoryHandle?: (n: string) => Promise<unknown> } | null =>
    h && typeof h === 'object' ? (h as { name?: string; getDirectoryHandle?: (n: string) => Promise<unknown> }) : null;
  const r = asDir(root);
  if (!r?.getDirectoryHandle) return null;
  if (r.name === 'proposals') return r;
  try {
    const pg = r.name === '.projectgraph' ? r : await r.getDirectoryHandle('.projectgraph');
    const pgd = asDir(pg);
    if (pgd?.getDirectoryHandle) return await pgd.getDirectoryHandle('proposals');
  } catch {
    /* fall through */
  }
  try {
    return await r.getDirectoryHandle('proposals');
  } catch {
    return null;
  }
}

/** Walks a FileSystemDirectoryHandle (Chromium/Edge showDirectoryPicker). */
async function collectFromDirectoryHandle(handle: unknown, path: string, out: CollectedFile[]): Promise<void> {
  if (out.length >= MAX_DROPPED_FILES || !handle || typeof handle !== 'object') return;
  const h = handle as { kind?: string; name?: string; getFile?: () => Promise<File>; values?: () => AsyncIterable<unknown> };
  if (h.kind === 'file' && typeof h.getFile === 'function') {
    const f = await h.getFile();
    out.push({ file: f, relativePath: path || f.name });
  } else if (h.kind === 'directory' && typeof h.values === 'function' && h.name && !SKIP_DIR_NAMES.has(h.name)) {
    for await (const entry of h.values()) {
      const e = entry as { name?: string };
      await collectFromDirectoryHandle(entry, path ? `${path}/${e.name ?? ''}` : (e.name ?? ''), out);
      if (out.length >= MAX_DROPPED_FILES) return;
    }
  }
}

/** Collects files from a drop, expanding dropped folders recursively (bounded). */
async function collectDroppedFiles(dt: DataTransfer): Promise<CollectedFile[]> {
  const out: CollectedFile[] = [];
  const visit = (entry: FileSystemEntry): Promise<void> =>
    new Promise((resolvePromise) => {
      if (out.length >= MAX_DROPPED_FILES) return resolvePromise();
      if (entry.isFile) {
        (entry as FileSystemFileEntry).file(
          (f) => {
            out.push({ file: f, relativePath: entry.fullPath.replace(/^\//, '') || f.name });
            resolvePromise();
          },
          () => resolvePromise(),
        );
      } else if (entry.isDirectory) {
        if (SKIP_DIR_NAMES.has(entry.name)) return resolvePromise();
        const reader = (entry as FileSystemDirectoryEntry).createReader();
        const readBatch = () =>
          reader.readEntries(
            async (entries) => {
              for (const e of entries) await visit(e);
              if (entries.length > 0 && out.length < MAX_DROPPED_FILES) readBatch();
              else resolvePromise();
            },
            () => resolvePromise(),
          );
        readBatch();
      } else resolvePromise();
    });
  const entries: FileSystemEntry[] = [];
  for (const item of Array.from(dt.items)) {
    if (item.kind !== 'file') continue;
    const entry = typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null;
    if (entry) entries.push(entry);
  }
  if (entries.length > 0) {
    for (const e of entries) await visit(e);
    return out;
  }
  return Array.from(dt.files).map((f) => ({ file: f, relativePath: f.webkitRelativePath || f.name }));
}

export function App() {
  const [state, dispatch] = useReducer(reducer, initialState, initialAppState);
  const stateRef = useRef(state);
  stateRef.current = state;
  const [dialog, setDialog] = useState<DialogState>({ kind: 'none' });
  const [loadError, setLoadError] = useState<{ file: string; issues: Issue[] } | null>(() =>
    embeddedLoad && !embeddedLoad.ok ? { file: 'embedded project in this file', issues: embeddedLoad.issues } : null,
  );
  // Proposals waiting for the human's decision in this tab (ADR-029). The durable
  // queue is the files in proposals/ on disk; this tray is the visible alarm that
  // rebuilds whenever a folder/file set containing proposals is opened.
  const [pendingProposals, setPendingProposals] = useState<CollectedFile[]>([]);
  // Folder watcher (ADR-030): retained directory handle from showDirectoryPicker +
  // keys of proposal files already known, so polling notices only genuinely new ones.
  const proposalsDirRef = useRef<unknown>(null);
  const knownProposalKeysRef = useRef<Set<string>>(new Set());
  const [activity, setActivity] = useState<AgentActivity | null>(() => (embeddedActivity && hasActivity(embeddedActivity) ? embeddedActivity : null));
  const [activityLive, setActivityLive] = useState(false);
  const activityKeyRef = useRef<string>('');
  const clearProposalWatch = () => {
    proposalsDirRef.current = null;
    knownProposalKeysRef.current = new Set();
    activityKeyRef.current = '';
    setActivity(null);
    setActivityLive(false);
  };
  const importInput = useRef<HTMLInputElement>(null);
  const proposalInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement | null>(null);

  useEffect(() => installUnloadWarning(() => hasUnexportedWork(stateRef.current)), []);

  const dirty = isDirty(state);
  const close = () => setDialog({ kind: 'none' });

  // ---------- guarded actions ----------
  const guardUnexported = (purpose: string, proceed: () => void) => {
    if (isDirty(stateRef.current)) return setDialog({ kind: 'draft-blocks', purpose });
    if (hasUnexportedWork(stateRef.current)) return setDialog({ kind: 'unexported', purpose, proceed });
    proceed();
  };

  const exportProject = useCallback((doc: ProjectDocument, onDone?: () => void): boolean => {
    const text = serializeDocument(doc.prefix, doc.suffix, doc.project);
    if (utf8ByteLength(text) > LIMITS.maxBytes) {
      setLoadError({ file: 'PROJECT.md', issues: [{ code: 'size', path: '', message: 'The document exceeds 2 MiB and cannot be exported.' }] });
      return false;
    }
    const r = downloadText('PROJECT.md', text);
    if (!r.ok) {
      setDialog({ kind: 'fallback', filename: 'PROJECT.md', text, error: r.error });
      return false;
    }
    dispatch({ type: 'export-requested' });
    onDone?.();
    return true;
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

  async function onProposalFile(file: File, queue: CollectedFile[] = [], proposalNumber = 1, proposalTotal = 1, currentFile?: CollectedFile) {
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
    const cf = currentFile ?? { file, relativePath: file.name };
    setPendingProposals((prev) => {
      const key = (c: CollectedFile) => `${c.relativePath}|${c.file.name}|${c.file.size}`;
      const merged = [cf, ...queue, ...prev];
      const seen = new Set<string>();
      return merged.filter((c) => (seen.has(key(c)) ? false : (seen.add(key(c)), true)));
    });
    setDialog({ kind: 'proposal', proposal: r.value, proposalName: file.name, currentFile: cf, review: rv.value, base, draft, firstAdoption, queue, proposalNumber, proposalTotal });
  }

  /** Opens the next queued proposal against an explicit base/draft pair (after an accept/skip). */
  async function openQueuedProposal(queue: CollectedFile[], base: ProjectDocument, draft: ProjectDocument, proposalNumber: number, proposalTotal: number, currentFile?: CollectedFile) {
    const [first, ...rest] = queue;
    if (!first) {
      setDialog({ kind: 'none' });
      return;
    }
    setLoadError(null);
    const bytes = await readFileBytes(first.file);
    const r = loadDocumentBytes(bytes);
    if (!r.ok) {
      setLoadError({ file: first.file.name, issues: r.issues });
      setDialog({ kind: 'none' });
      return;
    }
    const rv = reviewProposal(base, draft, r.value);
    if (!rv.ok) {
      setLoadError({ file: first.file.name, issues: rv.issues });
      setDialog({ kind: 'none' });
      return;
    }
    const cf = currentFile ?? first;
    setPendingProposals([cf, ...rest]);
    setDialog({ kind: 'proposal', proposal: r.value, proposalName: first.file.name, currentFile: cf, review: rv.value, base, draft, firstAdoption: false, queue: rest, proposalNumber, proposalTotal });
  }

  /**
   * Writes an agent-request file from the inspector Ask box (ADR-033). With a watched
   * proposals/ handle (folder opened via directory picker) it lands directly in
   * proposals/agent-requests/; otherwise it downloads for the human/agent to place.
   */
  async function writeAgentRequestFile(nodeId: string, text: string): Promise<string> {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*$/, '').replace('T', '-');
    const filename = `request-${stamp}-${nodeId}.md`;
    const dir = proposalsDirRef.current as { getDirectoryHandle?: (n: string, o?: { create?: boolean }) => Promise<unknown> } | null;
    if (dir && typeof dir.getDirectoryHandle === 'function') {
      try {
        const sub = (await dir.getDirectoryHandle('agent-requests', { create: true })) as {
          getFileHandle: (n: string, o?: { create?: boolean }) => Promise<{ createWritable: () => Promise<{ write: (t: string) => Promise<void>; close: () => Promise<void> }> }>;
        };
        const fh = await sub.getFileHandle(filename, { create: true });
        const writable = await fh.createWritable();
        await writable.write(text);
        await writable.close();
        dispatch({
          type: 'notice',
          notice: `Agent request saved to proposals/agent-requests/${filename} — say “check” in your agent chat (or it will pick it up on its next check).`,
        });
        return `Saved to proposals/agent-requests/${filename} — tell your agent “check”, or it will pick it up on its next check.`;
      } catch {
        // fall through to download
      }
    }
    const r = downloadText(filename, text);
    return r.ok
      ? `Downloaded ${filename}. Put it in .projectgraph/proposals/agent-requests/ (or tell your agent that filename in Downloads), then say “check”.`
      : `Could not save the request (${r.error}). Use Copy node for chat instead.`;
  }

  /**
   * Approval wake-up signal (ADR-038): on Apply, write proposals/approvals/approval-rev<N>-*.md
   * through the retained folder handle so a waiting agent shell (wait-approval.mjs)
   * wakes with the decision. Without a handle this is a no-op — the PROJECT.md download
   * itself is the signal the wait script detects, with no second download forced.
   */
  async function writeApprovalSignal(doc: ProjectDocument, info: { actor: string; reason: string }): Promise<void> {
    const dir = proposalsDirRef.current as { getDirectoryHandle?: (n: string, o?: { create?: boolean }) => Promise<unknown> } | null;
    if (!dir || typeof dir.getDirectoryHandle !== 'function') return;
    try {
      const sub = (await dir.getDirectoryHandle('approvals', { create: true })) as {
        getFileHandle: (n: string, o?: { create?: boolean }) => Promise<{ createWritable: () => Promise<{ write: (t: string) => Promise<void>; close: () => Promise<void> }> }>;
      };
      const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*$/, '').replace('T', '-');
      const filename = `approval-rev${doc.project.revision}-${stamp}.md`;
      const changed = doc.project.history.at(-1)?.changedNodeIds ?? [];
      const decideNode = doc.project.nodes.find((n) => /^decide/i.test(n.id) || /^decide/i.test(n.title));
      const notesAt = decideNode ? decideNode.description.indexOf('Option notes') : -1;
      const decideNotes = decideNode && notesAt >= 0 ? decideNode.description.slice(notesAt, notesAt + 2000) : '';
      const text = [
        '# ProjectGraph approval',
        '',
        `Approved revision: ${doc.project.revision}`,
        `Actor: ${info.actor}`,
        `Reason: ${info.reason}`,
        `At: ${nowUtc()}`,
        `Changed nodes: ${changed.join(', ') || '(project-level)'}`,
        `Project: ${doc.project.id} · sourceRef ${doc.project.sourceRef}`,
        ...(decideNotes ? ['', 'Human notes / start instruction (from DECIDE node):', decideNotes] : []),
        '',
        'Agent: verify PROJECT.md on disk has reached this revision before implementing. Then update proposals/agent-activity.md as you start (Node/step/touched), and the editor will zoom to your current node.',
        '',
      ].join('\n');
      const fh = await sub.getFileHandle(filename, { create: true });
      const writable = await fh.createWritable();
      await writable.write(text);
      await writable.close();
      dispatch({ type: 'notice', notice: `Approval signal saved for the waiting agent (proposals/approvals/${filename}).` });
    } catch {
      // No signal written; the wait script also detects the PROJECT.md download/revision.
    }
  }

  /** Single-node scope approve into the draft, then straight to Review & Apply (ADR-036). */
  function approveNodeAndReview(nodeId: string) {
    const cur = stateRef.current;
    if (!cur.draft) return;
    const r = updateNode(cur.draft.project, nodeId, { scope: 'approved' });
    if (!r.ok) {
      dispatch({ type: 'notice', notice: r.issues.map((i) => i.message).join(' ') });
      return;
    }
    dispatch({ type: 'set-project', project: r.value });
    setDialog({ kind: 'review' });
  }

  /**
   * One-click option approval (ADR-036): approves every proposed leaf under each
   * ticked option group, appends the human's notes to the DECIDE node's description
   * so the choice + reasons persist in the graph, then opens Review & Apply.
   */
  function approveOptions(groupIds: string[], notes: Record<string, string>, startNote = '') {
    const cur = stateRef.current;
    if (!cur.draft) return;
    let proj = cur.draft.project;
    const titles: string[] = [];
    for (const gid of groupIds) {
      const r = approveProposedDescendants(proj, gid);
      if (!r.ok) {
        dispatch({ type: 'notice', notice: r.issues.map((i) => i.message).join(' ') });
        return;
      }
      proj = r.value;
      titles.push(proj.nodes.find((n) => n.id === gid)?.title ?? gid);
    }
    const decide = proj.nodes.find((n) => /^decide/i.test(n.id) || /^decide/i.test(n.title));
    if (decide) {
      const lines = groupIds.map((gid) => {
        const title = proj.nodes.find((n) => n.id === gid)?.title ?? gid;
        const note = (notes[gid] ?? '').trim();
        return `- ${title}: ${note || 'approved (no note)'}`;
      });
      if (startNote.trim()) lines.unshift(`- Start instruction: ${startNote.trim()}`);
      const r = updateNode(proj, decide.id, { description: appendDecisionNote(decide.description, `Option notes (${nowUtc()}):\n${lines.join('\n')}`) });
      if (r.ok) proj = r.value;
    }
    dispatch({ type: 'set-project', project: proj });
    dispatch({ type: 'notice', notice: `Option(s) approved into the draft: ${titles.join(', ')}. Review changes to apply — approval is not verification.` });
    setDialog({ kind: 'review' });
  }

  /** Reopens the first waiting proposal from the tray (ADR-029). */
  async function openFirstPending() {
    const [first, ...rest] = pendingProposals;
    if (!first) return;
    const s = stateRef.current;
    if (!s.base || !s.draft) {
      await onProposalFile(first.file, rest, 1, pendingProposals.length, first);
      return;
    }
    await openQueuedProposal(pendingProposals, s.base, s.draft, 1, pendingProposals.length, first);
  }

  /** Folder picked or dragged in: the editor finds PROJECT.md / a proposal itself. */
  async function openPickedFiles(collected: CollectedFile[]) {
    if (collected.length === 0) return;
    setLoadError(null);
    const pick = pickDroppedFile(collected.map((c) => ({ name: c.file.name, relativePath: c.relativePath })));
    if (!pick && collected.length === 1 && /\.md$/i.test(collected[0].file.name)) {
      // A single explicitly opened/picked/dropped .md keeps the old Import contract:
      // any filename (e.g. a browser-renamed "PROJECT (1).md") is judged by validation,
      // not by its name. Proposal-looking names still route to proposal review.
      if (/proposal/i.test(collected[0].file.name)) await onProposalFile(collected[0].file);
      else await onImportFile(collected[0].file);
      return;
    }
    if (!pick) {
      setLoadError({
        file: 'dropped folder',
        issues: [
          {
            code: 'envelope',
            path: '',
            message: 'No PROJECT.md or PROJECT.proposed.md was found inside. Drop the project folder (or its .projectgraph folder), a PROJECT.md, or a proposal file.',
          },
        ],
      });
      return;
    }
    const file = collected[pick.index].file;
    const queueIdx = proposalQueueIndices(collected.map((c) => ({ name: c.file.name, relativePath: c.relativePath })));
    const proposalFiles = queueIdx.map((i) => collected[i]);
    if (pick.kind === 'project') {
      // Project loads now; any proposals in the same folder become the waiting
      // tray instead of being silently ignored (ADR-029).
      if (proposalFiles.length) setPendingProposals(proposalFiles);
      await onImportFile(file);
      if (proposalFiles.length) {
        dispatch({
          type: 'notice',
          notice: `${proposalFiles.length} proposal(s) from the folder are waiting for your review — use the waiting-proposals bar when ready. Nothing is applied yet.`,
        });
      }
    } else {
      // Queue every proposal in the set (proposal 1..N in path order) instead of
      // silently opening only one; accepting/rejecting advances (ADR-028/029).
      const ordered = proposalFiles.length ? proposalFiles : [collected[pick.index]];
      await onProposalFile(ordered[0].file, ordered.slice(1), 1, ordered.length, ordered[0]);
    }
  }

  /** Folder opening that works in every desktop browser (ADR-028). */
  const isFirefox = typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent);
  const canPickDirectory = typeof window !== 'undefined' && 'showDirectoryPicker' in window;
  async function onOpenFolderClick() {
    const w = window as unknown as { showDirectoryPicker?: () => Promise<unknown> };
    if (typeof w.showDirectoryPicker === 'function') {
      try {
        const handle = await w.showDirectoryPicker();
        const collected: CollectedFile[] = [];
        await collectFromDirectoryHandle(handle, '', collected);
        try {
          const proposalsDir = await findProposalsDirHandle(handle);
          if (proposalsDir) {
            proposalsDirRef.current = proposalsDir;
            knownProposalKeysRef.current = new Set(
              collected.filter((c) => isProposalPath(c.relativePath)).map((c) => proposalKey(c.file.name, c.file.size, c.file.lastModified)),
            );
          }
        } catch {
          /* watching is best-effort; opening still works without it */
        }
        const activityFile = collected.find((c) => c.file.name === 'agent-activity.md');
        if (activityFile) {
          try {
            const parsed = parseAgentActivity(await activityFile.file.text());
            if (hasActivity(parsed)) {
              setActivity(parsed);
              setActivityLive(true);
              activityKeyRef.current = proposalKey(activityFile.file.name, activityFile.file.size, activityFile.file.lastModified);
            }
          } catch {
            /* snapshot/live polling will retry */
          }
        }
        await openPickedFiles(collected);
      } catch {
        // User cancelled the picker (AbortError) — nothing to do.
      }
      return;
    }
    if (isFirefox) {
      // Firefox's folder chooser greys out Upload unless the folder row itself is
      // selected — a trap. Prefer the file picker here; drag-and-drop a folder
      // onto the page still works and is the fastest Firefox path.
      importInput.current?.click();
      return;
    }
    folderInput.current?.click();
  }

  const loadSample = () => {
    const r = loadDocumentText(sampleText);
    if (!r.ok) return setLoadError({ file: 'sample', issues: r.issues });
    setPendingProposals([]);
    clearProposalWatch();
    dispatch({ type: 'load', doc: r.value, exportState: 'from-file', notice: SAMPLE_NOTICE });
  };

  // ---------- keyboard: Delete selected node; Ctrl/Cmd+C copies it for chat (never while typing) ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.closest('input, textarea, select, [contenteditable="true"]') || t.closest('[role="dialog"]'))) return;
      const s = stateRef.current;
      if (!s.selectedId || !s.draft?.project.nodes.some((n) => n.id === s.selectedId)) return;
      if (e.key === 'Delete') {
        setDialog({ kind: 'delete-node', nodeId: s.selectedId });
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        if (window.getSelection()?.toString()) return; // a real text selection wins
        e.preventDefault();
        const node = s.draft.project.nodes.find((n) => n.id === s.selectedId)!;
        const text = formatNodeForChat(s.draft.project, node.id, deriveStatuses(s.draft.project).get(node.id));
        void copyTextToClipboard(text).then((ok) =>
          dispatch({
            type: 'notice',
            notice: ok
              ? `Copied node "${node.title}" (${node.id}) — paste it into your agent chat with your instruction.`
              : 'Copy failed in this browser — clipboard permission denied. Use the inspector copy button or select the node text manually.',
          }),
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Auto-refresh (ADR-030): when the folder was opened via showDirectoryPicker we
  // hold its proposals/ handle; poll it (and on window focus) for new proposal files.
  useEffect(() => {
    async function scanForNewProposals() {
      const dir = proposalsDirRef.current as { values?: () => AsyncIterable<{ kind?: string; getFile?: () => Promise<File> }> } | null;
      if (!dir || typeof dir.values !== 'function') return;
      try {
        const scanned: { key: string; file: File }[] = [];
        for await (const entry of dir.values()) {
          if (entry.kind !== 'file' || typeof entry.getFile !== 'function') continue;
          const f = await entry.getFile();
          if (f.name === 'agent-activity.md') {
            const key = proposalKey(f.name, f.size, f.lastModified);
            if (key !== activityKeyRef.current) {
              activityKeyRef.current = key;
              const parsed = parseAgentActivity(await f.text());
              if (hasActivity(parsed)) {
                setActivity(parsed);
                setActivityLive(true);
              }
            }
            continue;
          }
          if (!isProposalPath(f.name)) continue;
          scanned.push({ key: proposalKey(f.name, f.size, f.lastModified), file: f });
        }
        const fresh = diffNewKeys(knownProposalKeysRef.current, scanned.map((s) => s.key));
        for (const key of fresh) {
          knownProposalKeysRef.current.add(key);
          const found = scanned.find((s) => s.key === key);
          if (!found) continue;
          const collected: CollectedFile = { file: found.file, relativePath: `proposals/${found.file.name}` };
          setPendingProposals((prev) =>
            prev.some((c) => proposalKey(c.file.name, c.file.size, c.file.lastModified) === key) ? prev : [...prev, collected],
          );
          dispatch({ type: 'notice', notice: `New proposal arrived: ${found.file.name} — added to the waiting list. Nothing is applied yet.` });
        }
      } catch {
        // Permission/transient errors retry on the next tick.
      }
    }
    const id = window.setInterval(() => void scanForNewProposals(), 5000);
    window.addEventListener('focus', scanForNewProposals);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', scanForNewProposals);
    };
  }, []);

  // Drag & drop anywhere (ADR-027): a folder, PROJECT.md, or a proposal file.
  useEffect(() => {
    const prevent = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      if (!e.dataTransfer) return;
      e.preventDefault();
      void collectDroppedFiles(e.dataTransfer).then(openPickedFiles);
    };
    window.addEventListener('dragover', prevent);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', prevent);
      window.removeEventListener('drop', onDrop);
    };
    // openPickedFiles/onImportFile read state via stateRef, so the first-render closure stays correct.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hidden = (
    <>
      <input
        ref={importInput}
        type="file"
        accept=".md,text/markdown,text/plain"
        multiple
        hidden
        data-testid="import-input"
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files).map((f) => ({ file: f, relativePath: f.webkitRelativePath || f.name })) : [];
          e.target.value = '';
          void openPickedFiles(files);
        }}
      />
      <input ref={proposalInput} type="file" accept=".md,text/markdown,text/plain" hidden data-testid="proposal-input" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void onProposalFile(f); }} />
      <input
        ref={(el) => {
          folderInput.current = el;
          // Directory picking is not in React's types; set the attribute imperatively where supported.
          if (el && !el.hasAttribute('webkitdirectory')) el.setAttribute('webkitdirectory', '');
        }}
        type="file"
        hidden
        data-testid="folder-input"
        aria-label="Open a project folder"
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files).map((f) => ({ file: f, relativePath: f.webkitRelativePath || f.name })) : [];
          e.target.value = '';
          void openPickedFiles(files);
        }}
      />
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
      openQueuedProposal={openQueuedProposal}
      onClearPending={() => setPendingProposals([])}
      onProjectSwitched={() => {
        setPendingProposals([]);
        clearProposalWatch();
      }}
      onApproveOptions={(g, n, start) => approveOptions(g, n, start)}
      writeApprovalSignal={(doc, info) => writeApprovalSignal(doc, info)}
      onWriteRequestFile={(nodeId, text) => writeAgentRequestFile(nodeId, text)}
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
          {pendingProposals.length > 0 && (
            <div className="pending-banner" data-testid="pending-banner" role="status">
              <span>
                ⏳ {pendingProposals.length} proposal(s) waiting for your review — nothing is applied until you add items to the draft and Review &amp; Apply.
              </span>
              <button type="button" className="primary" onClick={() => void openFirstPending()}>
                Review next proposal
              </button>
            </div>
          )}
          {state.notice && (
            <div className="notice" role="status">
              {state.notice}{' '}
              <button type="button" className="ghost" aria-label="Dismiss notice" onClick={() => dispatch({ type: 'notice', notice: null })}>
                ✕
              </button>
            </div>
          )}
          <div className="start-actions">
            <button type="button" className="primary" onClick={() => void onOpenFolderClick()}>
              {canPickDirectory || !isFirefox ? 'Open a project folder…' : 'Open PROJECT.md…'}
            </button>
            <button type="button" onClick={() => setDialog({ kind: 'agent-note', mode: 'standalone' })}>Brainstorm note…</button>
            <button type="button" onClick={() => importInput.current?.click()}>Import PROJECT.md</button>
            <button type="button" onClick={() => proposalInput.current?.click()}>Review proposal (adopt existing project)…</button>
            <button type="button" onClick={() => setDialog({ kind: 'new' })}>Create project</button>
            <button type="button" onClick={loadSample}>Load sample</button>
          </div>
          <p className="drop-hint" data-testid="drop-hint">
            Fastest way to check a project: ask your coding agent to make an <em>openable copy</em> (<code>projectgraph-open.html</code> in the
            project root) and double-click that — the project is already open. Or drag and drop your project folder, its <code>.projectgraph</code>{' '}
            folder, a <code>PROJECT.md</code>, or a proposal file anywhere on this page and the editor finds the right file itself.
            {isFirefox && <> In Firefox, dragging the folder onto this page is the reliable path — its folder chooser greys out <em>Upload</em> unless the folder row itself is selected.</>}
          </p>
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
        onOpenFolder={() => void onOpenFolderClick()}
        onProposal={() => proposalInput.current?.click()}
        onNew={() => guardUnexported('create a new project', () => setDialog({ kind: 'new' }))}
        onSample={() => guardUnexported('load the sample', loadSample)}
        onCloseProject={() =>
          guardUnexported('close the project', () => {
            setPendingProposals([]);
            clearProposalWatch();
            dispatch({ type: 'close' });
          })
        }
        pendingCount={pendingProposals.length}
        onReviewPending={() => void openFirstPending()}
        activity={activity}
        activityLive={activityLive}
        onSendAgentRequest={(nodeId, text) => writeAgentRequestFile(nodeId, text)}
        onApproveGroup={(groupId) => {
          const cur = stateRef.current;
          if (!cur.draft) return;
          const r = approveProposedDescendants(cur.draft.project, groupId);
          if (!r.ok) {
            dispatch({ type: 'notice', notice: r.issues.map((i) => i.message).join(' ') });
            return;
          }
          dispatch({ type: 'set-project', project: r.value });
          dispatch({ type: 'notice', notice: 'Group nodes marked approved in the draft. Review changes to apply — approval is not verification.' });
          setDialog({ kind: 'review' });
        }}
        onApproveNode={(id) => approveNodeAndReview(id)}
        onApproveOptions={(g, n) => approveOptions(g, n)}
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
  onOpenFolder: () => void;
  onProposal: () => void;
  onNew: () => void;
  onSample: () => void;
  onCloseProject: () => void;
  onDownloadProject: () => void;
  pendingCount: number;
  onReviewPending: () => void;
  activity: AgentActivity | null;
  activityLive: boolean;
  onSendAgentRequest: (nodeId: string, text: string) => Promise<string>;
  onApproveGroup: (groupId: string) => void;
  onApproveNode: (nodeId: string) => void;
  onApproveOptions: (groupIds: string[], notes: Record<string, string>) => void;
}

function Workspace(props: WorkspaceProps) {
  const { state, dispatch, dirty, setDialog } = props;
  const base = state.base!;
  const draft = state.draft!;
  const p = draft.project;
  const statuses = useMemo(() => deriveStatuses(p), [p]);
  const counts = useMemo(() => projectCounts(p, statuses), [p, statuses]);
  const screenPreviews = useMemo(() => previewsInProject(p.nodes), [p]);
  const optionGroups = useMemo(() => optionGroupsOf(p), [p]);
  const pendingOptions = optionGroups.filter((o) => o.leaves.some((l) => l.scope === 'proposed'));
  const [filters, setFilters] = useState<Filters>({ search: '', scope: 'all', status: 'all' });
  const [view, setView] = useState<'graph' | 'list'>('graph');
  const [connectType, setConnectType] = useState<EdgeType>('depends_on');
  const [edgeId, setEdgeId] = useState<string | null>(null);
  const [edgeError, setEdgeError] = useState<Issue[]>([]);
  const [viewportOpen, setViewportOpen] = useState(false);
  const visible = useMemo(() => visibleNodeIds(p, statuses, filters), [p, statuses, filters]);
  const onViewport = useCallback((v: Viewport) => dispatch({ type: 'set-viewport', viewport: v }), [dispatch]);
  const controls = useGraphControls(visible, onViewport, p.nodes);
  // Zoom to the agent's current node when live activity moves (ADR-038), and to the
  // first changed node right after an Apply — visual only, saved viewport untouched.
  const prevActivityNodeRef = useRef<string | null>(null);
  useEffect(() => {
    const nid = props.activity?.nodeId;
    if (props.activityLive && nid && nid !== prevActivityNodeRef.current && p.nodes.some((n) => n.id === nid)) {
      prevActivityNodeRef.current = nid;
      onSelect(nid);
      controls.focusNode(nid);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.activity?.nodeId, props.activityLive]);
  const prevRevisionRef = useRef(base.project.revision);
  useEffect(() => {
    if (base.project.revision !== prevRevisionRef.current) {
      prevRevisionRef.current = base.project.revision;
      const changed = base.project.history.at(-1)?.changedNodeIds?.[0];
      if (changed && p.nodes.some((n) => n.id === changed)) {
        onSelect(changed);
        controls.focusNode(changed);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base.project.revision]);
  const selected = p.nodes.find((n) => n.id === state.selectedId) ?? null;
  const setProject = (proj: Project) => dispatch({ type: 'set-project', project: proj });
  const onSelect = useCallback((id: string | null) => dispatch({ type: 'select', id }), [dispatch]);

  const exportLabel = dirty ? 'Draft changes' : state.exportState === 'unexported' ? 'Applied — not yet exported' : state.exportState === 'requested' ? 'Download requested' : state.embedded ? 'Matches embedded copy' : 'Matches imported file';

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
          <button type="button" onClick={props.onOpenFolder}>Open folder…</button>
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
      {props.pendingCount > 0 && (
        <div className="pending-banner" data-testid="pending-banner" role="status">
          <span>
            ⏳ {props.pendingCount} proposal(s) waiting for your review — nothing is applied until you add items to the draft and Review &amp; Apply.
          </span>
          <button type="button" className="primary" onClick={props.onReviewPending}>
            Review next proposal
          </button>
        </div>
      )}
      {props.activity && hasActivity(props.activity) && (
        <div className="activity-panel" data-testid="agent-activity" role="status">
          <strong>{props.activityLive ? '● LIVE agent activity' : 'Agent activity snapshot'}</strong>
          {props.activity.status && <span className="state-pill">{props.activity.status}</span>}
          {props.activity.nodeId && p.nodes.some((n) => n.id === props.activity!.nodeId) ? (
            <button
              type="button"
              className="link"
              onClick={() => {
                onSelect(props.activity!.nodeId!);
                controls.focusNode(props.activity!.nodeId!);
              }}
            >
              {p.nodes.find((n) => n.id === props.activity!.nodeId)?.title} ({props.activity.nodeId})
            </button>
          ) : props.activity.nodeId ? (
            <span className="muted">node {props.activity.nodeId}</span>
          ) : null}
          {props.activity.step && <span>{props.activity.step}</span>}
          {props.activity.touched.length > 0 && (
            <span className="activity-touched">
              touched: {props.activity.touched.map((f) => <code key={f}>{f}</code>)}
            </span>
          )}
          {props.activity.drift && !/^(none|ok|no drift|clean)$/i.test(props.activity.drift) && <span className="warn">⚠ Drift: {props.activity.drift}</span>}
          {props.activity.updated && <span className="muted">updated {props.activity.updated}</span>}
          {props.activity.next && <span className="muted">next: {props.activity.next}</span>}
        </div>
      )}
      {pendingOptions.length > 0 && (
        <div className="pending-banner" data-testid="options-banner" role="status">
          <span>🧭 {pendingOptions.length} option(s) to choose — tick the one you like, add a note, one-click approve.</span>
          <button type="button" className="primary" onClick={() => setDialog({ kind: 'options' })}>
            Review options
          </button>
        </div>
      )}
      {state.embedded && (
        <div className="embedded-banner" data-testid="embedded-banner" role="status">
          Opened from an embedded copy of PROJECT.md (revision {base.project.revision}) inside this file. The PROJECT.md on disk has not changed:
          after Review &amp; Apply, use Download PROJECT.md to keep your changes, then regenerate this openable copy (ask your agent, or re-run
          make-openable) so it stops showing the old snapshot.
          {embeddedMeta && (
            <span data-testid="embedded-meta">
              {' '}Snapshot generated {embeddedMeta.generatedAt ?? 'at an unknown time'}
              {embeddedMeta.sourceRef ? ` from sourceRef ${embeddedMeta.sourceRef}` : ''} — if PROJECT.md changed since, this copy is stale.
            </span>
          )}
        </div>
      )}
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
          <button type="button" disabled={counts.proposed === 0} onClick={() => setDialog({ kind: 'approve-all' })}>
            Approve all proposed{counts.proposed > 0 ? ` (${counts.proposed})` : ''}…
          </button>
          <button type="button" disabled={screenPreviews.length === 0} onClick={() => setDialog({ kind: 'screen-preview' })}>
            Screens{screenPreviews.length > 0 ? ` (${screenPreviews.length})` : ''}…
          </button>
          <button type="button" onClick={() => setDialog({ kind: 'agent-note', mode: 'standalone' })}>
            Brainstorm note…
          </button>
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
              onNodeDoubleClick={(id) => {
                onSelect(id);
                requestAnimationFrame(() => {
                  const el = document.getElementById('inspector-title') as HTMLInputElement | null;
                  el?.focus();
                  el?.select();
                });
              }}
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
            allStatuses={statuses}
            onToggleMarkReviewed={() => dispatch({ type: 'toggle-mark-reviewed', nodeId: selected.id })}
            onRequestDelete={() => setDialog({ kind: 'delete-node', nodeId: selected.id })}
            onRequestDeleteEdge={(id) => setDialog({ kind: 'delete-edge', edgeId: id })}
            onSelect={(id) => onSelect(id)}
            onSendAgentRequest={props.onSendAgentRequest}
            onApproveGroup={props.onApproveGroup}
            onApproveNode={props.onApproveNode}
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
  exportProject: (doc: ProjectDocument, onDone?: () => void) => boolean;
  openQueuedProposal: (queue: CollectedFile[], base: ProjectDocument, draft: ProjectDocument, proposalNumber: number, proposalTotal: number) => Promise<void>;
  onClearPending: () => void;
  onProjectSwitched: () => void;
  onApproveOptions: (groupIds: string[], notes: Record<string, string>, startNote?: string) => void;
  writeApprovalSignal: (doc: ProjectDocument, info: { actor: string; reason: string }) => Promise<void>;
  onWriteRequestFile: (nodeId: string, text: string) => Promise<string>;
}) {
  const { dialog, close, state, dispatch, setDialog } = props;
  const base = state.base;
  const draft = state.draft;
  const allStatuses = useMemo(() => (draft ? deriveStatuses(draft.project) : new Map()), [draft]);
  // After a proposal accept/reject sequence ends, if the draft actually changed,
  // go straight to Review & Apply (name + reason) instead of leaving the human
  // to hunt for the Review changes button (ADR-030).
  const openReviewIfChanged = (resultDraft: ProjectDocument) => {
    if (dialog.kind === 'proposal' && !documentsEqual(dialog.base, resultDraft)) setDialog({ kind: 'review' });
    else close();
  };

  switch (dialog.kind) {
    case 'none':
      return null;
    case 'new':
      return (
        <NewProjectDialog
          onCancel={close}
          onCreate={(id, title) => {
            props.onProjectSwitched();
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
          onApplied={(doc, info) => {
            dispatch({ type: 'applied', doc });
            void props.writeApprovalSignal(doc, info);
            close();
          }}
          onApplyAndDownload={(doc, info) => {
            dispatch({ type: 'applied', doc });
            void props.writeApprovalSignal(doc, info);
            // exportProject opens the copy-manually fallback itself on failure.
            if (props.exportProject(doc)) close();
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
            props.onProjectSwitched();
            dispatch({ type: 'load', doc: dialog.candidate, exportState: 'from-file', notice: `Replaced with imported revision ${dialog.candidate.project.revision}.` });
            close();
          }}
        />
      );
    case 'approve-all': {
      if (!draft) return null;
      const candidates = proposedLeaves(draft.project);
      return (
        <ApproveAllDialog
          nodes={candidates.map((n) => ({ id: n.id, title: n.title, kind: n.kind }))}
          onCancel={close}
          onConfirm={() => {
            const r = approveProposedLeaves(draft.project);
            if (!r.ok) {
              dispatch({ type: 'notice', notice: r.issues.map((i) => i.message).join(' ') });
              close();
              return;
            }
            dispatch({ type: 'set-project', project: r.value });
            dispatch({ type: 'notice', notice: `${candidates.length} proposed node(s) marked approved in the draft. Review changes to apply — approval is not verification.` });
            setDialog({ kind: 'review' });
          }}
        />
      );
    }
    case 'options': {
      if (!draft) return null;
      return (
        <OptionsDialog
          options={optionGroupsOf(draft.project).map((o) => ({
            groupId: o.group.id,
            title: o.group.title,
            description: o.group.description,
            approved: isOptionApproved(o),
            leaves: o.leaves.map((l) => ({ id: l.id, title: l.title, kind: l.kind, scope: l.scope, criteriaCount: l.criteria.length })),
          }))}
          onApproveOptions={(g, n) => setDialog({ kind: 'agent-note', mode: 'approval', groupIds: g, notes: n })}
          onClose={close}
        />
      );
    }
    case 'agent-note': {
      if (dialog.mode === 'approval') {
        const titles = dialog.groupIds.map((gid) => draft?.project.nodes.find((n) => n.id === gid)?.title ?? gid).join(', ');
        return (
          <AgentNoteDialog
            mode="approval"
            contextLabel={titles}
            onCancel={close}
            onSend={async (note) => {
              props.onApproveOptions(dialog.groupIds, dialog.notes, note);
              return 'Approved — review is next.';
            }}
          />
        );
      }
      const sel = state.selectedId ? draft?.project.nodes.find((n) => n.id === state.selectedId) : undefined;
      return (
        <AgentNoteDialog
          mode="standalone"
          contextLabel={sel ? `${sel.title} (${sel.id})` : undefined}
          onCancel={close}
          onSend={async (txt) => {
            const proj = draft?.project ?? null;
            const text = formatBrainstormRequest(
              proj ? { id: proj.id, title: proj.title, revision: proj.revision, sourceRef: proj.sourceRef } : null,
              txt,
              sel ? { id: sel.id, title: sel.title } : null,
            );
            return props.onWriteRequestFile(sel?.id ?? 'brainstorm', text);
          }}
        />
      );
    }
    case 'screen-preview': {
      if (!draft) return null;
      return (
        <ScreenPreviewDialog
          screens={previewsInProject(draft.project.nodes)}
          statusOf={(id) => allStatuses.get(id)?.display}
          nodeTitleOf={(id) => draft.project.nodes.find((n) => n.id === id)?.title}
          onPickNode={(id) => dispatch({ type: 'select', id })}
          onAskNode={(id) => {
            dispatch({ type: 'select', id });
            close();
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                const el = document.getElementById('agent-instruction') as HTMLTextAreaElement | null;
                el?.focus();
              }),
            );
          }}
          onClose={close}
        />
      );
    }
    case 'proposal':
      return (
        <ProposalDialog
          draft={dialog.draft}
          proposal={dialog.proposal}
          review={dialog.review}
          firstAdoption={dialog.firstAdoption}
          queueLabel={dialog.proposalTotal > 1 ? `Proposal ${dialog.proposalNumber} of ${dialog.proposalTotal} — ${dialog.proposalName}` : undefined}
          cancelLabel="Later — keep waiting"
          onCancel={close}
          onReject={() => {
            dispatch({
              type: 'notice',
              notice: `Rejected ${dialog.proposalName} in this session. The file is untouched in proposals/ — delete it there if you never want it again; re-dropping the folder brings it back to the waiting list.`,
            });
            if (dialog.queue.length) void props.openQueuedProposal(dialog.queue, dialog.base, dialog.draft, dialog.proposalNumber + 1, dialog.proposalTotal);
            else {
              props.onClearPending();
              openReviewIfChanged(dialog.draft);
            }
          }}
          onAccept={(next) => {
            if (dialog.firstAdoption) {
              dispatch({ type: 'load-with-draft', base: dialog.base, draft: next, exportState: 'unexported', notice: 'Proposal items added to a new draft. Review changes and apply to create revision 1.' });
            } else {
              dispatch({ type: 'set-draft', draft: next });
              dispatch({ type: 'notice', notice: 'Selected proposal items were added to the draft. Review changes to apply them.' });
            }
            if (dialog.queue.length) void props.openQueuedProposal(dialog.queue, dialog.base, next, dialog.proposalNumber + 1, dialog.proposalTotal);
            else {
              props.onClearPending();
              openReviewIfChanged(next);
            }
          }}
        />
      );
    case 'fallback':
      return <TextFallbackDialog filename={dialog.filename} text={dialog.text} error={dialog.error} onClose={close} />;
    default:
      return null;
  }
}
