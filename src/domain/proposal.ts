// Item-level review of an agent-generated proposal (ADR-018).
// Nothing here mutates inputs; the caller copies the returned draft into state.

import type { Issue, Result } from '../document/envelope';
import { retiredNodeIds, semanticIssues } from './validate';
import { nowUtc } from './revision';
import type { Evidence, GraphEdge, GraphNode, Project, ProjectDocument } from './types';

export type ProposalItemKind =
  | 'node-add'
  | 'node-field'
  | 'node-omit'
  | 'edge-add'
  | 'edge-remove'
  | 'evidence-add'
  | 'project-title'
  | 'project-sourceRef'
  | 'narrative-prefix'
  | 'narrative-suffix'
  | 'rejected';

export type ProposalField =
  | 'kind'
  | 'title'
  | 'description'
  | 'scope'
  | 'workflow'
  | 'criteria'
  | 'sourcePaths'
  | 'implementation'
  | 'discovery'
  | 'confidence'
  | 'inferenceEvidence'
  | 'sourceReferences';

export const PROPOSAL_FIELDS: readonly ProposalField[] = [
  'kind', 'title', 'description', 'scope', 'workflow', 'criteria', 'sourcePaths',
  'implementation', 'discovery', 'confidence', 'inferenceEvidence', 'sourceReferences',
];

const DEFINITION_FIELDS: ReadonlySet<ProposalField> = new Set(['kind', 'title', 'description', 'criteria', 'sourcePaths']);
const DISCOVERY_FIELDS: ReadonlySet<ProposalField> = new Set(['implementation', 'discovery', 'confidence', 'inferenceEvidence', 'sourceReferences']);

export interface ProposalItem {
  key: string;
  kind: ProposalItemKind;
  nodeId?: string;
  field?: ProposalField;
  title: string;
  old?: string;
  new?: string;
  flags: string[];
  conflict: boolean;
  selectable: boolean;
  defaultSelected: boolean;
  /** keys of node-add items this item requires (edges to new nodes, evidence for new nodes) */
  requires: string[];
}

export interface ProposalReview {
  projectId: string;
  staleBase: boolean;
  notices: string[];
  items: ProposalItem[];
  unchangedNodeCount: number;
}

const fmt = (v: unknown): string => {
  if (v === undefined) return '(not set)';
  if (typeof v === 'string') return v === '' ? '(empty)' : v;
  if (Array.isArray(v)) {
    if (v.length === 0) return '(none)';
    return v
      .map((x) => {
        if (typeof x === 'string') return `• ${x}`;
        if (x && typeof x === 'object' && 'text' in x) return `• [${(x as { id: string }).id}] ${(x as { text: string }).text}`;
        if (x && typeof x === 'object' && 'path' in x) {
          const r = x as { path: string; note: string };
          return `• ${r.path}${r.note ? ` — ${r.note}` : ''}`;
        }
        return `• ${JSON.stringify(x)}`;
      })
      .join('\n');
  }
  return JSON.stringify(v);
};

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const tupleKey = (e: GraphEdge) => `${e.type}|${e.source}|${e.target}`;

// ----- duplicate detection (ADR-023) -----
// A node ID is identity. Titles and criteria are feature-identity evidence; a shared source
// file is NOT (one file often implements several features), so it is reported as a possible
// relationship only. sourceReferences are discovery hints and are not compared at all.
const STOP = new Set(['a', 'an', 'the', 'to', 'of', 'for', 'and', 'or', 'in', 'on', 'with', 'by', 'from', 'all', 'is', 'be']);
const stem = (w: string) => (w.length > 5 && w.endsWith('ing') ? w.slice(0, -3) : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
function titleTokens(t: string): Set<string> {
  return new Set(norm(t).split(' ').filter((w) => w && !STOP.has(w)).map(stem));
}
function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}
const criteriaKey = (n: GraphNode) => n.criteria.map((c) => norm(c.text)).filter(Boolean).sort().join('|');
const isGroup = (n: GraphNode) => n.kind === 'group';

/** Feature-identity reason why `n` may duplicate `x`, or null. Exported for tests. */
export function duplicateReason(n: GraphNode, x: GraphNode): string | null {
  if (isGroup(n) !== isGroup(x)) return null;
  if (norm(n.title) && norm(n.title) === norm(x.title)) return 'same title';
  const sim = jaccard(titleTokens(n.title), titleTokens(x.title));
  if (sim >= 0.8) return 'nearly identical title';
  const sharesPath = n.sourcePaths.some((p) => x.sourcePaths.includes(p));
  if (sim >= 0.5 && sharesPath) return 'similar title and shared source files';
  const ck = criteriaKey(n);
  if (!isGroup(n) && ck && ck === criteriaKey(x)) return 'identical acceptance criteria';
  return null;
}

/** Empty revision-0 project used as the comparison base for a first adoption. */
export function emptyShellFor(proposal: Project, at: string = nowUtc()): ProjectDocument {
  return {
    prefix: '',
    suffix: '',
    project: {
      schemaVersion: 1,
      id: proposal.id,
      title: proposal.title,
      revision: 0,
      sourceRef: 'unversioned',
      updatedAt: at,
      viewport: { ...proposal.viewport },
      nodes: [],
      edges: [],
      evidence: [],
      reviews: [],
      history: [],
    },
  };
}

export function reviewProposal(base: ProjectDocument, draft: ProjectDocument, proposalDoc: ProjectDocument): Result<ProposalReview> {
  const B = base.project;
  const D = draft.project;
  const P = proposalDoc.project;
  if (P.id !== B.id) {
    return {
      ok: false,
      issues: [{ code: 'semantic', path: 'id', message: `This proposal is for project "${P.id}", but the open project is "${B.id}". Open the matching project first.` }],
    };
  }
  const items: ProposalItem[] = [];
  const notices: string[] = [];
  const staleBase = P.revision < B.revision || P.history.length < B.history.length;
  if (staleBase) {
    notices.push(`Stale base: the proposal was built from revision ${P.revision}; the open project is at revision ${B.revision}. Changes to existing nodes are treated as conflicts.`);
  }
  if (P.revision > B.revision) {
    notices.push(`The proposal claims revision ${P.revision}, newer than the open revision ${B.revision}. Proposals must not append history; check whether you opened the latest PROJECT.md.`);
  }

  const baseById = new Map(B.nodes.map((n) => [n.id, n]));
  const draftById = new Map(D.nodes.map((n) => [n.id, n]));
  const propById = new Map(P.nodes.map((n) => [n.id, n]));
  const retired = retiredNodeIds(B);
  const firstAdoption = B.revision === 0 && B.nodes.length === 0;

  // ----- nodes added by the proposal -----
  for (const n of P.nodes) {
    if (draftById.has(n.id)) continue;
    const key = `node-add:${n.id}`;
    if (retired.has(n.id)) {
      items.push({ key, kind: 'rejected', nodeId: n.id, title: `Add ${n.kind} "${n.title}" (${n.id})`, flags: [`ID "${n.id}" belonged to a deleted node and is retired.`], conflict: true, selectable: false, defaultSelected: false, requires: [] });
      continue;
    }
    const flags: string[] = [];
    let conflict = false;
    if (baseById.has(n.id)) {
      flags.push('Conflict: this node is deleted in your unapplied draft.');
      conflict = true;
    }
    const related: string[] = [];
    for (const x of D.nodes) {
      const why = duplicateReason(n, x);
      if (why) {
        flags.push(`Possible duplicate of "${x.title}" (${x.id}): ${why}.`);
        conflict = true;
      } else if (n.sourcePaths.some((p) => x.sourcePaths.includes(p))) {
        related.push(x.id);
      }
    }
    if (related.length) {
      const shown = related.slice(0, 5).join(', ') + (related.length > 5 ? ` and ${related.length - 5} more` : '');
      flags.push(`Shares source files with ${shown} (possible relationship, not a conflict).`);
    }
    if (n.kind !== 'group' && n.scope === 'approved') {
      flags.push('Conflict: proposal adds this as approved scope; scope approval is a human decision.');
      conflict = true;
    }
    items.push({
      key,
      kind: 'node-add',
      nodeId: n.id,
      title: `Add ${n.kind} "${n.title}" (${n.id}) — ${n.scope}${n.discovery ? `, ${n.discovery}` : ''}${n.confidence ? `, ${n.confidence} confidence` : ''}`,
      new: [
        n.description,
        n.implementation ? `Implementation: ${n.implementation}` : '',
        n.criteria.length ? `Criteria:\n${fmt(n.criteria)}` : '',
        n.sourcePaths.length ? `Source paths:\n${fmt(n.sourcePaths)}` : '',
        n.inferenceEvidence?.length ? `Inference evidence:\n${fmt(n.inferenceEvidence)}` : '',
        n.sourceReferences?.length ? `Source references:\n${fmt(n.sourceReferences)}` : '',
      ].filter(Boolean).join('\n'),
      flags,
      conflict,
      selectable: true,
      defaultSelected: !conflict,
      requires: [],
    });
  }

  // ----- field changes to existing nodes -----
  let unchanged = 0;
  for (const p of P.nodes) {
    const d = draftById.get(p.id);
    if (!d) continue;
    const b = baseById.get(p.id);
    let any = false;
    for (const field of PROPOSAL_FIELDS) {
      const pv = p[field];
      const dv = d[field];
      if (same(pv, dv)) continue;
      // An absent optional discovery field in the proposal means "no opinion", not "clear it".
      if (DISCOVERY_FIELDS.has(field) && pv === undefined) continue;
      any = true;
      const flags: string[] = [];
      let conflict = false;
      if (staleBase) {
        flags.push('Conflict: proposal is based on an older revision.');
        conflict = true;
      }
      if (field === 'kind') {
        flags.push('Conflict: changing a node kind changes its meaning.');
        conflict = true;
      }
      if (field === 'scope') {
        if (pv === 'approved') flags.push('Conflict: promotes scope to approved — a human decision.');
        else if (dv === 'approved') flags.push('Conflict: removes approved scope.');
        else flags.push('Conflict: scope changes are human decisions.');
        conflict = true;
      }
      if (DEFINITION_FIELDS.has(field) && b?.scope === 'approved') {
        flags.push('Conflict: changes the definition of approved scope (makes existing evidence stale).');
        conflict = true;
      }
      if (DISCOVERY_FIELDS.has(field) && d.lastReviewedAt) {
        flags.push(`Conflict: a human reviewed this node's discovery metadata at ${d.lastReviewedAt}.`);
        conflict = true;
      }
      if (b && !same(b[field], dv)) {
        flags.push('Conflict: you have an unapplied edit to this field.');
        conflict = true;
      }
      if (field === 'workflow' && pv === 'needs_review') flags.push('Claims readiness for review; this is not verification.');
      items.push({
        key: `field:${p.id}:${field}`,
        kind: 'node-field',
        nodeId: p.id,
        field,
        title: `${d.title} (${p.id}): ${field}`,
        old: fmt(dv),
        new: fmt(pv),
        flags,
        conflict,
        selectable: true,
        defaultSelected: !conflict,
        requires: [],
      });
    }
    if (!any) unchanged++;
  }

  // ----- nodes omitted by the proposal -----
  for (const d of D.nodes) {
    if (propById.has(d.id)) continue;
    const ev = D.evidence.filter((e) => e.nodeId === d.id).length;
    const rv = D.reviews.filter((r) => r.nodeId === d.id).length;
    items.push({
      key: `node-omit:${d.id}`,
      kind: 'node-omit',
      nodeId: d.id,
      title: `Omitted by proposal: ${d.kind} "${d.title}" (${d.id})`,
      old: `Selecting this DELETES the node${ev || rv ? ` with ${ev} evidence record(s) and ${rv} review(s)` : ''} and its relations. Consider marking it discovery "missing" instead.`,
      flags: ['Conflict: omission is not evidence of removal.'],
      conflict: true,
      selectable: true,
      defaultSelected: false,
      requires: [],
    });
  }

  // ----- edges -----
  const draftTuples = new Map(D.edges.map((e) => [tupleKey(e), e]));
  const propTuples = new Map(P.edges.map((e) => [tupleKey(e), e]));
  for (const [k, e] of propTuples) {
    if (draftTuples.has(k)) continue;
    const requires: string[] = [];
    const flags: string[] = [];
    let selectable = true;
    for (const end of [e.source, e.target]) {
      if (draftById.has(end)) continue;
      if (items.some((it) => it.key === `node-add:${end}` && it.kind === 'node-add')) requires.push(`node-add:${end}`);
      else {
        selectable = false;
        flags.push(`Endpoint "${end}" is not available.`);
      }
    }
    if (e.type === 'contains' && D.edges.some((x) => x.type === 'contains' && x.target === e.target)) {
      flags.push('Conflict: the child already has a parent group; also select the removal of the old relation.');
    }
    const conflict = flags.some((f) => f.startsWith('Conflict')) || staleBase;
    items.push({
      key: `edge-add:${k}`,
      kind: 'edge-add',
      title: `Add relation ${e.source} ${e.type === 'related' ? '↔' : '→'} ${e.target} (${e.type})`,
      flags,
      conflict,
      selectable,
      defaultSelected: selectable && !conflict,
      requires,
    });
  }
  for (const [k, e] of draftTuples) {
    if (propTuples.has(k)) continue;
    if (!propById.has(e.source) || !propById.has(e.target)) continue; // covered by omission
    items.push({
      key: `edge-remove:${k}`,
      kind: 'edge-remove',
      title: `Remove relation ${e.source} ${e.type === 'related' ? '↔' : '→'} ${e.target} (${e.type})`,
      flags: ['Conflict: removes an existing relation.'],
      conflict: true,
      selectable: true,
      defaultSelected: false,
      requires: [],
    });
  }

  // ----- evidence and reviews -----
  const draftEv = new Map(D.evidence.map((e) => [e.id, e]));
  for (const e of P.evidence) {
    const existing = draftEv.get(e.id);
    if (existing) {
      if (!same(existing, e)) {
        items.push({ key: `rejected-ev:${e.id}`, kind: 'rejected', nodeId: e.nodeId, title: `Altered evidence record ${e.id}`, flags: ['Rejected: evidence records are immutable; add a new record instead.'], conflict: true, selectable: false, defaultSelected: false, requires: [] });
      }
      continue;
    }
    if (B.evidence.some((x) => x.id === e.id)) continue;
    const flags = [`Recorded by "${e.recordedBy}" — confirm this check actually ran. ProjectGraph did not run it.`];
    const requires: string[] = [];
    let selectable = true;
    if (!draftById.has(e.nodeId)) {
      if (items.some((it) => it.key === `node-add:${e.nodeId}`)) requires.push(`node-add:${e.nodeId}`);
      else {
        selectable = false;
        flags.push(`Node "${e.nodeId}" is not available.`);
      }
    }
    const target = draftById.get(e.nodeId) ?? propById.get(e.nodeId);
    if (target && (e.nodeVersion !== target.contentVersion || e.sourceRef !== D.sourceRef)) {
      flags.push('Bound to a different node version or sourceRef: it will be historical, not current.');
    }
    items.push({
      key: `evidence-add:${e.id}`,
      kind: 'evidence-add',
      nodeId: e.nodeId,
      title: `Add ${e.result.toUpperCase()} evidence ${e.id} for ${e.nodeId} (criteria ${e.criterionIds.join(', ')})`,
      new: `${e.summary}${e.artifact ? `\nArtifact: ${e.artifact}` : ''}\nsourceRef ${e.sourceRef}, node version ${e.nodeVersion}, ${e.method}, ${e.recordedAt}`,
      flags,
      conflict: true,
      selectable,
      defaultSelected: false,
      requires,
    });
  }
  for (const e of D.evidence) {
    if (!P.evidence.some((x) => x.id === e.id) && propById.has(e.nodeId)) {
      notices.push(`The proposal omits evidence ${e.id}; existing evidence is kept.`);
    }
  }
  const draftRv = new Map(D.reviews.map((r) => [r.id, r]));
  for (const r of P.reviews) {
    const existing = draftRv.get(r.id);
    if (existing && same(existing, r)) continue;
    items.push({
      key: `rejected-rv:${r.id}`,
      kind: 'rejected',
      nodeId: r.nodeId,
      title: existing ? `Altered review record ${r.id}` : `New review record ${r.id} (${r.decision}) for ${r.nodeId}`,
      flags: [existing ? 'Rejected: review records are immutable.' : 'Rejected: human reviews cannot be imported through a proposal. Record a review yourself in the inspector.'],
      conflict: true,
      selectable: false,
      defaultSelected: false,
      requires: [],
    });
  }

  // ----- project fields and narrative -----
  if (P.title !== D.title) {
    items.push({ key: 'project-title', kind: 'project-title', title: 'Project title', old: D.title, new: P.title, flags: [], conflict: !firstAdoption, selectable: true, defaultSelected: firstAdoption, requires: [] });
  }
  if (P.sourceRef !== D.sourceRef) {
    items.push({
      key: 'project-sourceRef',
      kind: 'project-sourceRef',
      title: 'sourceRef (code snapshot under review)',
      old: D.sourceRef,
      new: P.sourceRef,
      flags: ['Changing sourceRef makes existing reviews stale. Confirm the reference matches the code you are reviewing.'],
      conflict: true,
      selectable: true,
      defaultSelected: false,
      requires: [],
    });
  }
  const narrativeEmpty = draft.prefix.trim() === '' && draft.suffix.trim() === '';
  // A difference only in line endings (CRLF vs LF, e.g. from Git autocrlf) is not a narrative change:
  // keep the user's bytes and do not offer a replacement.
  const sameText = (a: string, b: string) => a.replace(/\r\n/g, '\n') === b.replace(/\r\n/g, '\n');
  if (!sameText(proposalDoc.prefix, draft.prefix)) {
    items.push({ key: 'narrative-prefix', kind: 'narrative-prefix', title: 'Narrative before the data block', old: draft.prefix || '(empty)', new: proposalDoc.prefix || '(empty)', flags: narrativeEmpty ? [] : ['Replaces your narrative text.'], conflict: !narrativeEmpty, selectable: true, defaultSelected: narrativeEmpty, requires: [] });
  }
  if (!sameText(proposalDoc.suffix, draft.suffix)) {
    items.push({ key: 'narrative-suffix', kind: 'narrative-suffix', title: 'Narrative after the data block', old: draft.suffix || '(empty)', new: proposalDoc.suffix || '(empty)', flags: narrativeEmpty ? [] : ['Replaces your narrative text.'], conflict: !narrativeEmpty, selectable: true, defaultSelected: narrativeEmpty, requires: [] });
  }

  // A default selection must be self-consistent: an item whose required node addition is not
  // preselected (e.g. a possible duplicate) is not preselected either. Repeat until stable.
  for (let changed = true; changed; ) {
    changed = false;
    const pre = new Set(items.filter((i) => i.defaultSelected).map((i) => i.key));
    for (const it of items) {
      if (it.defaultSelected && it.requires.some((r) => !pre.has(r))) {
        it.defaultSelected = false;
        changed = true;
      }
    }
  }
  return { ok: true, value: { projectId: P.id, staleBase, notices, items, unchangedNodeCount: unchanged } };
}

function uniqueId(base: string, taken: Set<string>): string {
  let id = base.slice(0, 64);
  for (let k = 2; taken.has(id); k++) {
    const suffix = `-${k}`;
    id = base.slice(0, 64 - suffix.length) + suffix;
  }
  taken.add(id);
  return id;
}

/** Copy the selected proposal items into a new draft. Returns issues if the result would be invalid. */
export function applyProposalSelection(
  draft: ProjectDocument,
  proposalDoc: ProjectDocument,
  review: ProposalReview,
  selected: ReadonlySet<string>,
): Result<ProjectDocument> {
  const P = proposalDoc.project;
  const propById = new Map(P.nodes.map((n) => [n.id, n]));
  const chosen = review.items.filter((it) => it.selectable && selected.has(it.key));
  const issues: Issue[] = [];
  for (const it of chosen) {
    for (const req of it.requires) {
      if (!selected.has(req)) issues.push({ code: 'semantic', path: it.key, message: `"${it.title}" needs "${review.items.find((x) => x.key === req)?.title ?? req}" to be selected too.` });
    }
  }
  if (issues.length) return { ok: false, issues };

  let nodes: GraphNode[] = draft.project.nodes.map((n) => ({ ...n }));
  let edges: GraphEdge[] = [...draft.project.edges];
  let evidence: Evidence[] = [...draft.project.evidence];
  let reviews = [...draft.project.reviews];
  let { title, sourceRef } = draft.project;
  let { prefix, suffix } = draft;

  // 1. additions
  for (const it of chosen.filter((x) => x.kind === 'node-add')) {
    // lastReviewedAt is human-only: never imported from a proposal.
    const { lastReviewedAt: ignoredReviewTime, ...rest } = structuredCloneSafe(propById.get(it.nodeId!)!);
    void ignoredReviewTime;
    nodes.push({ ...rest, contentVersion: 1 });
  }
  // 2. field changes
  for (const it of chosen.filter((x) => x.kind === 'node-field')) {
    const p = propById.get(it.nodeId!)!;
    const field = it.field!;
    nodes = nodes.map((n) => (n.id === it.nodeId ? ({ ...n, [field]: structuredCloneSafe(p[field]) } as GraphNode) : n));
  }
  // 3. omissions = deletions
  const deleted = new Set(chosen.filter((x) => x.kind === 'node-omit').map((x) => x.nodeId!));
  if (deleted.size) {
    nodes = nodes.filter((n) => !deleted.has(n.id));
    edges = edges.filter((e) => !deleted.has(e.source) && !deleted.has(e.target));
    evidence = evidence.filter((e) => !deleted.has(e.nodeId));
    reviews = reviews.filter((r) => !deleted.has(r.nodeId));
  }
  // 4. edge removals and additions
  const removeKeys = new Set(chosen.filter((x) => x.kind === 'edge-remove').map((x) => x.key.slice('edge-remove:'.length)));
  edges = edges.filter((e) => !removeKeys.has(tupleKey(e)));
  const takenEdgeIds = new Set(edges.map((e) => e.id));
  for (const it of chosen.filter((x) => x.kind === 'edge-add')) {
    const k = it.key.slice('edge-add:'.length);
    const pe = P.edges.find((e) => tupleKey(e) === k)!;
    const edgeId = uniqueId(pe.id, takenEdgeIds);
    edges.push({ ...pe, id: edgeId });
  }
  // 5. evidence
  for (const it of chosen.filter((x) => x.kind === 'evidence-add')) {
    const e = P.evidence.find((x) => `evidence-add:${x.id}` === it.key)!;
    evidence.push({ ...e, criterionIds: [...e.criterionIds] });
  }
  // 6. project/narrative
  for (const it of chosen) {
    if (it.kind === 'project-title') title = P.title;
    if (it.kind === 'project-sourceRef') sourceRef = P.sourceRef;
    if (it.kind === 'narrative-prefix') prefix = proposalDoc.prefix;
    if (it.kind === 'narrative-suffix') suffix = proposalDoc.suffix;
  }

  const project: Project = { ...draft.project, title, sourceRef, nodes, edges, evidence, reviews };
  const sem = semanticIssues(project, { draft: true });
  if (sem.length) return { ok: false, issues: sem };
  return { ok: true, value: { prefix, suffix, project } };
}

function structuredCloneSafe<T>(v: T): T {
  return v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T);
}
