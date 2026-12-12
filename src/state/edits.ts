// Pure draft edit operations. Each returns a new Project or a list of issues;
// invalid edits never reach the draft.

import type { Issue, Result } from '../document/envelope';
import { definitionChanges } from '../domain/revision';
import { checkRelativePath, isValidTimestamp, retiredNodeIds, semanticIssues } from '../domain/validate';
import {
  ID_PATTERN,
  LIMITS,
  UNVERSIONED,
  type EdgeType,
  type Evidence,
  type GraphEdge,
  type GraphNode,
  type NodeKind,
  type Project,
  type Review,
} from '../domain/types';

const fail = (message: string, path = ''): Result<Project> => ({ ok: false, issues: [{ code: 'semantic', path, message }] });

function checked(p: Project): Result<Project> {
  const issues = semanticIssues(p, { draft: true });
  return issues.length ? { ok: false, issues } : { ok: true, value: p };
}

export function slugId(text: string, prefix = 'n'): string {
  let s = text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (!/^[a-z]/.test(s)) s = `${prefix}-${s}`.replace(/-+$/, '');
  return s.slice(0, 64).replace(/-+$/, '') || prefix;
}

export function uniqueIdFrom(seed: string, taken: Set<string>): string {
  let id = slugId(seed);
  if (!taken.has(id)) return id;
  for (let k = 2; ; k++) {
    const suffix = `-${k}`;
    id = slugId(seed).slice(0, 64 - suffix.length) + suffix;
    if (!taken.has(id)) return id;
  }
}

export function takenNodeIds(base: Project | null, draft: Project): Set<string> {
  const s = new Set(draft.nodes.map((n) => n.id));
  if (base) {
    for (const n of base.nodes) s.add(n.id);
    for (const r of retiredNodeIds(base)) s.add(r);
  }
  return s;
}

export interface NewNodeInput {
  id: string;
  kind: NodeKind;
  title: string;
  position: { x: number; y: number };
}

export function addNode(base: Project | null, p: Project, input: NewNodeInput): Result<Project> {
  if (p.nodes.length >= LIMITS.maxNodes) return fail(`The supported limit is ${LIMITS.maxNodes} nodes.`, 'nodes');
  if (!ID_PATTERN.test(input.id)) return fail('ID must be 1–64 lowercase letters, digits or "-", starting with a letter.', 'id');
  if (p.nodes.some((n) => n.id === input.id)) return fail(`ID "${input.id}" is already used.`, 'id');
  if (base && retiredNodeIds(base).has(input.id)) return fail(`ID "${input.id}" belonged to a deleted node and is retired.`, 'id');
  const title = input.title.trim();
  if (!title) return fail('Title is required.', 'title');
  if (title.length > LIMITS.titleMax) return fail(`Title exceeds ${LIMITS.titleMax} characters.`, 'title');
  const isGroup = input.kind === 'group';
  const node: GraphNode = {
    id: input.id,
    kind: input.kind,
    title,
    description: '',
    scope: isGroup ? 'approved' : 'proposed',
    workflow: 'planned',
    contentVersion: 1,
    criteria: [],
    sourcePaths: [],
    position: { x: Math.round(input.position.x), y: Math.round(input.position.y) },
  };
  return checked({ ...p, nodes: [...p.nodes, node] });
}

export type NodePatch = Partial<Omit<GraphNode, 'id' | 'contentVersion'>>;

export function updateNode(p: Project, nodeId: string, patch: NodePatch): Result<Project> {
  const idx = p.nodes.findIndex((n) => n.id === nodeId);
  if (idx === -1) return fail(`Node "${nodeId}" not found.`);
  const cur = p.nodes[idx];
  const next: GraphNode = { ...cur, ...patch, id: cur.id, contentVersion: cur.contentVersion };
  // drop optional keys explicitly set to undefined so serialization stays canonical
  for (const k of ['implementation', 'discovery', 'confidence', 'inferenceEvidence', 'sourceReferences', 'lastReviewedAt'] as const) {
    if (next[k] === undefined) delete next[k];
  }
  const issues: Issue[] = [];
  if (!next.title.trim()) issues.push({ code: 'semantic', path: 'title', message: 'Title is required.' });
  if (next.title.length > LIMITS.titleMax) issues.push({ code: 'limit', path: 'title', message: `Title exceeds ${LIMITS.titleMax} characters.` });
  if (next.description.length > LIMITS.descriptionMax) issues.push({ code: 'limit', path: 'description', message: `Description exceeds ${LIMITS.descriptionMax} characters.` });
  if (next.criteria.length > LIMITS.maxCriteria) issues.push({ code: 'limit', path: 'criteria', message: `At most ${LIMITS.maxCriteria} criteria.` });
  next.criteria.forEach((c, k) => {
    if (!ID_PATTERN.test(c.id)) issues.push({ code: 'semantic', path: `criteria[${k}].id`, message: `Criterion ID "${c.id}" is invalid.` });
    if (!c.text.trim()) issues.push({ code: 'semantic', path: `criteria[${k}].text`, message: 'Criterion text is required.' });
    if (c.text.length > LIMITS.criterionTextMax) issues.push({ code: 'limit', path: `criteria[${k}].text`, message: 'Criterion text is too long.' });
  });
  if (next.sourcePaths.length > LIMITS.maxSourcePaths) issues.push({ code: 'limit', path: 'sourcePaths', message: `At most ${LIMITS.maxSourcePaths} source paths.` });
  next.sourcePaths.forEach((sp, k) => {
    const e = checkRelativePath(sp);
    if (e) issues.push({ code: 'semantic', path: `sourcePaths[${k}]`, message: `${sp}: ${e}` });
  });
  (next.sourceReferences ?? []).forEach((r, k) => {
    const e = checkRelativePath(r.path);
    if (e) issues.push({ code: 'semantic', path: `sourceReferences[${k}].path`, message: `${r.path}: ${e}` });
    if (r.note.length > LIMITS.noteMax) issues.push({ code: 'limit', path: `sourceReferences[${k}].note`, message: 'Note is too long.' });
  });
  if ((next.sourceReferences ?? []).length > LIMITS.maxSourceReferences) issues.push({ code: 'limit', path: 'sourceReferences', message: 'Too many source references.' });
  if ((next.inferenceEvidence ?? []).length > LIMITS.maxInferenceEvidence) issues.push({ code: 'limit', path: 'inferenceEvidence', message: `At most ${LIMITS.maxInferenceEvidence} inference-evidence lines.` });
  (next.inferenceEvidence ?? []).forEach((t, k) => {
    if (!t.trim()) issues.push({ code: 'semantic', path: `inferenceEvidence[${k}]`, message: 'Inference-evidence lines must not be blank.' });
  });
  if (!Number.isFinite(next.position.x) || !Number.isFinite(next.position.y) || Math.abs(next.position.x) > LIMITS.coordMax || Math.abs(next.position.y) > LIMITS.coordMax) {
    issues.push({ code: 'semantic', path: 'position', message: `Coordinates must be finite and within ±${LIMITS.coordMax}.` });
  }
  if (issues.length) return { ok: false, issues };
  const nodes = [...p.nodes];
  nodes[idx] = next;
  return checked({ ...p, nodes });
}

/** Footprint used to keep newly added nodes from stacking on top of existing ones (group cards are 240px wide). */
const SLOT = { w: 260, h: 130 };

/**
 * First position at or below `start` (stepping down one slot, then across a column)
 * whose footprint does not overlap any existing node. Integers, within coordinate limits.
 */
export function freePosition(p: Project, start: { x: number; y: number }): { x: number; y: number } {
  const clamp = (v: number) => Math.max(-LIMITS.coordMax, Math.min(LIMITS.coordMax, Math.round(v)));
  const free = (x: number, y: number) => p.nodes.every((n) => Math.abs(n.position.x - x) >= SLOT.w || Math.abs(n.position.y - y) >= SLOT.h);
  for (let col = 0; col < 20; col++) {
    for (let row = 0; row < 8; row++) {
      const x = clamp(start.x + col * SLOT.w);
      const y = clamp(start.y + row * SLOT.h);
      if (free(x, y)) return { x, y };
    }
  }
  return { x: clamp(start.x), y: clamp(start.y) };
}

/** Proposed leaves awaiting a human scope decision (bulk-approve candidate list). */
export function proposedLeaves(p: Project): GraphNode[] {
  return p.nodes.filter((n) => n.kind !== 'group' && n.scope === 'proposed');
}

/**
 * Marks every proposed leaf approved IN THE DRAFT (ADR-028). Scope approval only:
 * it verifies nothing, and the change still passes through Review & Apply like any
 * other draft edit. Groups are already approved by construction and are untouched.
 */
export function approveProposedLeaves(p: Project): Result<Project> {
  return checked({
    ...p,
    nodes: p.nodes.map((n) => (n.kind !== 'group' && n.scope === 'proposed' ? { ...n, scope: 'approved' as const } : n)),
  });
}

/**
 * Approves proposed leaves under one group (all descendants via contains) in the
 * draft — the "pick this option" action for brainstorm option groups (ADR-033).
 * Still draft-only and Review-&-Apply gated, exactly like bulk approve.
 */
export function approveProposedDescendants(p: Project, rootId: string): Result<Project> {
  const contains = new Map<string, string[]>();
  for (const e of p.edges) if (e.type === 'contains') contains.set(e.source, [...(contains.get(e.source) ?? []), e.target]);
  const descendants = new Set<string>();
  const visit = (id: string) => {
    for (const child of contains.get(id) ?? []) {
      if (descendants.has(child)) continue;
      descendants.add(child);
      visit(child);
    }
  };
  visit(rootId);
  return checked({
    ...p,
    nodes: p.nodes.map((n) =>
      descendants.has(n.id) && n.kind !== 'group' && n.scope === 'proposed' ? { ...n, scope: 'approved' as const } : n,
    ),
  });
}

export function moveNode(p: Project, nodeId: string, x: number, y: number): Project {
  const rx = Math.max(-LIMITS.coordMax, Math.min(LIMITS.coordMax, Math.round(x)));
  const ry = Math.max(-LIMITS.coordMax, Math.min(LIMITS.coordMax, Math.round(y)));
  return { ...p, nodes: p.nodes.map((n) => (n.id === nodeId ? { ...n, position: { x: rx, y: ry } } : n)) };
}

export interface DeletionImpact {
  edges: GraphEdge[];
  evidence: Evidence[];
  reviews: Review[];
  children: string[];
}

export function deletionImpact(p: Project, nodeId: string): DeletionImpact {
  return {
    edges: p.edges.filter((e) => e.source === nodeId || e.target === nodeId),
    evidence: p.evidence.filter((e) => e.nodeId === nodeId),
    reviews: p.reviews.filter((r) => r.nodeId === nodeId),
    children: p.edges.filter((e) => e.type === 'contains' && e.source === nodeId).map((e) => e.target),
  };
}

/** Deletes one node (a group's children survive as roots); removes incident edges, evidence and reviews. */
export function deleteNode(p: Project, nodeId: string): Result<Project> {
  if (!p.nodes.some((n) => n.id === nodeId)) return fail(`Node "${nodeId}" not found.`);
  return checked({
    ...p,
    nodes: p.nodes.filter((n) => n.id !== nodeId),
    edges: p.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
    evidence: p.evidence.filter((e) => e.nodeId !== nodeId),
    reviews: p.reviews.filter((r) => r.nodeId !== nodeId),
  });
}

export function addEdge(p: Project, type: EdgeType, a: string, b: string): Result<Project> {
  if (p.edges.length >= LIMITS.maxEdges) return fail(`The supported limit is ${LIMITS.maxEdges} relations.`);
  const s = p.nodes.find((n) => n.id === a);
  const t = p.nodes.find((n) => n.id === b);
  if (!s || !t) return fail('Both endpoints must exist.');
  if (a === b) return fail('A node cannot relate to itself.');
  let source = a;
  let target = b;
  if (type === 'contains') {
    if (s.kind !== 'group') return fail(`Only groups can contain nodes; "${s.title}" is a ${s.kind}.`);
    if (p.edges.some((e) => e.type === 'contains' && e.target === b)) return fail(`"${t.title}" already belongs to a group. Remove that relation first.`);
  } else if (type === 'depends_on') {
    if (s.kind === 'group' || t.kind === 'group') return fail('depends_on connects features/tasks only, never groups.');
  } else if (source > target) {
    [source, target] = [target, source];
  }
  if (p.edges.some((e) => e.type === type && e.source === source && e.target === target)) return fail('This relation already exists.');
  const taken = new Set(p.edges.map((e) => e.id));
  const id = uniqueIdFrom(`${source}-${type === 'depends_on' ? 'needs' : type === 'contains' ? 'has' : 'rel'}-${target}`, taken);
  const r = checked({ ...p, edges: [...p.edges, { id, type, source, target }] });
  if (!r.ok) {
    const cyc = r.issues.find((i) => i.message.includes('cycle'));
    if (cyc) return fail(`Rejected: ${cyc.message}`);
  }
  return r;
}

export function deleteEdge(p: Project, edgeId: string): Result<Project> {
  if (!p.edges.some((e) => e.id === edgeId)) return fail(`Relation "${edgeId}" not found.`);
  return checked({ ...p, edges: p.edges.filter((e) => e.id !== edgeId) });
}

/** Returns a reason when evidence/review entry must wait for the definition to be applied. */
export function bindingBlocker(base: Project | null, draft: Project, nodeId: string): string | null {
  const d = draft.nodes.find((n) => n.id === nodeId);
  if (!d) return 'Node not found.';
  if (d.kind === 'group') return 'Groups do not take evidence or reviews; their status is derived from children.';
  const b = base?.nodes.find((n) => n.id === nodeId);
  if (!base || !b) return 'This node has not been applied yet. Review and apply it first, then record evidence against the applied version.';
  if (base.sourceRef !== draft.sourceRef) return 'sourceRef has an unapplied change. Apply it first so evidence binds to the right snapshot.';
  const ch = definitionChanges(base, b, draft, d);
  if (ch.length) return `The node definition has unapplied changes (${ch.join(', ')}). Apply them first; evidence binds to the applied version.`;
  return null;
}

export interface EvidenceInput {
  criterionIds: string[];
  result: 'pass' | 'fail';
  method: 'automated' | 'manual';
  summary: string;
  artifact: string;
  recordedAt: string;
  recordedBy: string;
}

export function addEvidence(base: Project | null, p: Project, nodeId: string, input: EvidenceInput): Result<Project> {
  const blocker = bindingBlocker(base, p, nodeId);
  if (blocker) return fail(blocker);
  const n = p.nodes.find((x) => x.id === nodeId)!;
  const issues: Issue[] = [];
  if (input.criterionIds.length === 0) issues.push({ code: 'semantic', path: 'criterionIds', message: 'Select at least one criterion.' });
  if (!input.summary.trim()) issues.push({ code: 'semantic', path: 'summary', message: 'Describe the procedure, expected and actual result, and environment.' });
  if (input.summary.length > LIMITS.summaryMax) issues.push({ code: 'limit', path: 'summary', message: 'Summary is too long.' });
  if (!input.recordedBy.trim()) issues.push({ code: 'semantic', path: 'recordedBy', message: 'Enter who recorded this evidence.' });
  if (!isValidTimestamp(input.recordedAt)) issues.push({ code: 'semantic', path: 'recordedAt', message: 'Use a UTC time like 2026-11-12T09:30:00Z.' });
  const artifact = input.artifact.trim() ? input.artifact.trim() : null;
  if (artifact) {
    const e = checkRelativePath(artifact);
    if (e) issues.push({ code: 'semantic', path: 'artifact', message: e });
  }
  if (issues.length) return { ok: false, issues };
  const taken = new Set(p.evidence.map((e) => e.id));
  let k = p.evidence.length + 1;
  while (taken.has(`ev-${k}`)) k++;
  const ev: Evidence = {
    id: `ev-${k}`,
    nodeId,
    nodeVersion: n.contentVersion,
    sourceRef: p.sourceRef,
    criterionIds: [...input.criterionIds],
    result: input.result,
    method: input.method,
    summary: input.summary.trim(),
    artifact,
    recordedAt: input.recordedAt,
    recordedBy: input.recordedBy.trim(),
  };
  return checked({ ...p, evidence: [...p.evidence, ev] });
}

export interface ReviewInput {
  decision: 'verify' | 'reject';
  reviewedBy: string;
  notes: string;
  inspected: boolean;
  reviewedAt: string;
}

/** Latest current evidence IDs for every criterion, or a reason why verify is impossible. */
export function verifyCoverage(p: Project, nodeId: string): { evidenceIds: string[]; problem: string | null } {
  const n = p.nodes.find((x) => x.id === nodeId);
  if (!n) return { evidenceIds: [], problem: 'Node not found.' };
  if (n.criteria.length === 0) return { evidenceIds: [], problem: 'The node has no acceptance criteria.' };
  if (p.sourceRef === UNVERSIONED) return { evidenceIds: [], problem: 'sourceRef is "unversioned". Set the exact code snapshot first.' };
  const ids: string[] = [];
  for (const c of n.criteria) {
    let latest: Evidence | null = null;
    for (let k = p.evidence.length - 1; k >= 0; k--) {
      const e = p.evidence[k];
      if (e.nodeId === n.id && e.nodeVersion === n.contentVersion && e.sourceRef === p.sourceRef && e.criterionIds.includes(c.id)) {
        latest = e;
        break;
      }
    }
    if (!latest) return { evidenceIds: [], problem: `Criterion "${c.id}" has no current evidence.` };
    if (latest.result !== 'pass') return { evidenceIds: [], problem: `Latest evidence for "${c.id}" failed (${latest.id}).` };
    if (!ids.includes(latest.id)) ids.push(latest.id);
  }
  return { evidenceIds: ids, problem: null };
}

export function addReview(base: Project | null, p: Project, nodeId: string, input: ReviewInput): Result<Project> {
  const d = p.nodes.find((n) => n.id === nodeId);
  if (!d) return fail('Node not found.');
  // Workflow changes alone may accompany a review; definition/sourceRef changes may not.
  const blocker = bindingBlocker(base, p, nodeId);
  if (blocker) return fail(blocker);
  const issues: Issue[] = [];
  if (!input.reviewedBy.trim()) issues.push({ code: 'semantic', path: 'reviewedBy', message: 'Enter your own name as reviewer.' });
  if (!input.notes.trim()) issues.push({ code: 'semantic', path: 'notes', message: input.decision === 'reject' ? 'Explain why the evidence is rejected.' : 'Record what you inspected.' });
  if (!input.inspected) issues.push({ code: 'semantic', path: 'inspected', message: 'Confirm that you inspected these criteria and evidence.' });
  if (!isValidTimestamp(input.reviewedAt)) issues.push({ code: 'semantic', path: 'reviewedAt', message: 'Invalid UTC time.' });
  let evidenceIds: string[] = [];
  if (input.decision === 'verify') {
    const cov = verifyCoverage(p, nodeId);
    if (cov.problem) issues.push({ code: 'semantic', path: 'evidence', message: cov.problem });
    evidenceIds = cov.evidenceIds;
  }
  if (issues.length) return { ok: false, issues };
  const taken = new Set(p.reviews.map((r) => r.id));
  let k = p.reviews.length + 1;
  while (taken.has(`rv-${k}`)) k++;
  const review: Review = {
    id: `rv-${k}`,
    nodeId,
    nodeVersion: d.contentVersion,
    sourceRef: p.sourceRef,
    evidenceIds,
    decision: input.decision,
    reviewedBy: input.reviewedBy.trim(),
    reviewedAt: input.reviewedAt,
    notes: input.notes.trim(),
  };
  return checked({ ...p, reviews: [...p.reviews, review] });
}

export function setProjectFields(p: Project, fields: { title?: string; sourceRef?: string }): Result<Project> {
  const title = fields.title ?? p.title;
  const sourceRef = fields.sourceRef ?? p.sourceRef;
  if (!title.trim() || title.length > LIMITS.titleMax) return fail('Project title must be 1–120 characters.', 'title');
  if (!sourceRef.trim() || sourceRef.length > LIMITS.sourceRefMax) return fail('sourceRef must be 1–200 characters (use "unversioned" when there is no snapshot).', 'sourceRef');
  return { ok: true, value: { ...p, title, sourceRef } };
}
