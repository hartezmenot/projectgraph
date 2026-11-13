import { UNVERSIONED, type Evidence, type GraphNode, type Project, type Review } from './types';

export type DisplayStatus =
  | 'proposed'
  | 'deferred'
  | 'failed'
  | 'blocked'
  | 'verified'
  | 'needs_review'
  | 'in_progress'
  | 'planned'
  | 'empty';

export const STATUS_LABEL: Record<DisplayStatus, string> = {
  proposed: 'Proposed',
  deferred: 'Deferred',
  failed: 'Failed',
  blocked: 'Blocked',
  verified: 'Verified — human reviewed',
  needs_review: 'Needs review',
  in_progress: 'In progress',
  planned: 'Planned',
  empty: 'Empty group',
};

export const STATUS_ICON: Record<DisplayStatus, string> = {
  proposed: '◇',
  deferred: '⏸',
  failed: '✕',
  blocked: '⛔',
  verified: '✓',
  needs_review: '⚑',
  in_progress: '▶',
  planned: '○',
  empty: '∅',
};

export interface CriterionState {
  criterionId: string;
  text: string;
  latest: Evidence | null;
}

export interface Counts {
  approvedTotal: number;
  approvedVerified: number;
  proposed: number;
  deferred: number;
  byStatus: Record<DisplayStatus, number>;
}

export interface NodeStatus {
  display: DisplayStatus;
  reasons: string[];
  staleReview: boolean;
  freshReject: boolean;
  blockers: string[];
  criteria: CriterionState[];
  latestReview: Review | null;
  /** groups only */
  counts?: Counts;
}

function emptyCounts(): Counts {
  return {
    approvedTotal: 0,
    approvedVerified: 0,
    proposed: 0,
    deferred: 0,
    byStatus: { proposed: 0, deferred: 0, failed: 0, blocked: 0, verified: 0, needs_review: 0, in_progress: 0, planned: 0, empty: 0 },
  };
}

function latestEvidence(p: Project, n: GraphNode, criterionId: string): Evidence | null {
  for (let k = p.evidence.length - 1; k >= 0; k--) {
    const e = p.evidence[k];
    if (e.nodeId === n.id && e.nodeVersion === n.contentVersion && e.sourceRef === p.sourceRef && e.criterionIds.includes(criterionId)) {
      return e;
    }
  }
  return null;
}

function latestReviewFor(p: Project, nodeId: string): Review | null {
  for (let k = p.reviews.length - 1; k >= 0; k--) if (p.reviews[k].nodeId === nodeId) return p.reviews[k];
  return null;
}

export function deriveStatuses(p: Project): Map<string, NodeStatus> {
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const deps = new Map<string, string[]>();
  const children = new Map<string, string[]>();
  for (const e of p.edges) {
    if (e.type === 'depends_on') deps.set(e.source, [...(deps.get(e.source) ?? []), e.target]);
    if (e.type === 'contains') children.set(e.source, [...(children.get(e.source) ?? []), e.target]);
  }
  const out = new Map<string, NodeStatus>();
  const visiting = new Set<string>();

  function leaf(n: GraphNode): NodeStatus {
    const done = out.get(n.id);
    if (done) return done;
    if (visiting.has(n.id)) {
      // Defensive: cycles are rejected by validation; never report verified on a cycle.
      return { display: 'blocked', reasons: ['Dependency cycle'], staleReview: false, freshReject: false, blockers: [], criteria: [], latestReview: null };
    }
    visiting.add(n.id);
    const reasons: string[] = [];
    const criteria: CriterionState[] = n.criteria.map((c) => ({ criterionId: c.id, text: c.text, latest: latestEvidence(p, n, c.id) }));
    const review = latestReviewFor(p, n.id);
    const reviewCurrent = !!review && review.nodeVersion === n.contentVersion && review.sourceRef === p.sourceRef;
    const latestIds = criteria.map((c) => c.latest?.id).filter((x): x is string => !!x);
    const allCovered = criteria.length > 0 && criteria.every((c) => c.latest && c.latest.result === 'pass');
    const anyLatestFail = criteria.some((c) => c.latest?.result === 'fail');
    const coversLatest = !!review && latestIds.every((eid) => review.evidenceIds.includes(eid));
    const staleReview = !!review && (!reviewCurrent || (review.decision === 'verify' && !coversLatest));
    const freshReject = !!review && reviewCurrent && review.decision === 'reject';

    const blockers: string[] = [];
    for (const d of deps.get(n.id) ?? []) {
      const dn = byId.get(d);
      if (!dn) continue;
      const ds = leaf(dn);
      if (ds.display !== 'verified') blockers.push(dn.title);
    }

    let display: DisplayStatus;
    if (n.scope === 'proposed' || n.scope === 'deferred') {
      display = n.scope;
      reasons.push(n.scope === 'proposed' ? 'Scope is proposed: not approved work.' : 'Scope is deferred.');
    } else if (n.workflow === 'failed' || anyLatestFail) {
      display = 'failed';
      if (n.workflow === 'failed') reasons.push('Workflow is failed.');
      for (const c of criteria) if (c.latest?.result === 'fail') reasons.push(`Latest evidence for "${c.criterionId}" failed (${c.latest.id}).`);
    } else if (n.workflow === 'blocked') {
      display = 'blocked';
      reasons.push('Workflow is blocked.');
    } else if (blockers.length > 0) {
      display = 'blocked';
      reasons.push(`Waiting on prerequisite(s) not verified: ${blockers.join(', ')}.`);
      reasons.push(`Underlying workflow: ${n.workflow}.`);
    } else if (
      n.workflow === 'needs_review' &&
      n.criteria.length > 0 &&
      p.sourceRef !== UNVERSIONED &&
      review && review.decision === 'verify' && reviewCurrent &&
      allCovered && coversLatest &&
      review.evidenceIds.every((eid) => {
        const ev = p.evidence.find((e) => e.id === eid);
        return !!ev && ev.result === 'pass' && ev.nodeId === n.id && ev.nodeVersion === n.contentVersion && ev.sourceRef === p.sourceRef;
      })
    ) {
      display = 'verified';
      reasons.push(`Reviewed by recorded reviewer "${review.reviewedBy}" at ${review.reviewedAt} for version ${n.contentVersion} at sourceRef ${p.sourceRef}.`);
    } else if ((review && review.decision === 'reject') || n.workflow === 'needs_review' || ((n.workflow === 'planned' || n.workflow === 'in_progress') && staleReview)) {
      display = 'needs_review';
      if (freshReject) reasons.push('Latest review rejected the evidence.');
      else if (review && review.decision === 'reject') reasons.push('Latest review is a rejection (stale).');
      if (n.workflow === 'needs_review') reasons.push('Workflow claims readiness for review.');
      if (staleReview) reasons.push('Latest review is stale (version, sourceRef, or latest evidence changed).');
    } else if (n.workflow === 'in_progress') {
      display = 'in_progress';
    } else {
      display = 'planned';
    }

    if (display !== 'verified' && n.scope === 'approved') {
      if (n.criteria.length === 0) reasons.push('No acceptance criteria: cannot verify.');
      if (p.sourceRef === UNVERSIONED) reasons.push('sourceRef is "unversioned": cannot verify.');
      const missing = criteria.filter((c) => !c.latest).map((c) => c.criterionId);
      if (missing.length) reasons.push(`No current evidence for: ${missing.join(', ')}.`);
      if (!review) reasons.push('No human review recorded.');
      else if (staleReview) reasons.push('Review does not match the current version, sourceRef, or latest evidence.');
    }
    if (n.implementation === 'present' && display !== 'verified') {
      reasons.push('Implementation observed as present — this is not verification.');
    }

    const status: NodeStatus = { display, reasons, staleReview, freshReject, blockers, criteria, latestReview: review };
    visiting.delete(n.id);
    out.set(n.id, status);
    return status;
  }

  for (const n of p.nodes) if (n.kind !== 'group') leaf(n);

  function descendantLeaves(gid: string, seen: Set<string>, acc: Set<string>): void {
    for (const ch of children.get(gid) ?? []) {
      if (seen.has(ch)) continue;
      seen.add(ch);
      const cn = byId.get(ch);
      if (!cn) continue;
      if (cn.kind === 'group') descendantLeaves(ch, seen, acc);
      else acc.add(ch);
    }
  }

  for (const g of p.nodes) {
    if (g.kind !== 'group') continue;
    const leaves = new Set<string>();
    descendantLeaves(g.id, new Set([g.id]), leaves);
    const counts = countLeaves(p, [...leaves], out);
    let display: DisplayStatus;
    const reasons: string[] = [];
    const s = counts.byStatus;
    const approvedStatuses = [...leaves].filter((l) => byId.get(l)?.scope === 'approved').map((l) => out.get(l)!.display);
    if (leaves.size === 0) {
      display = 'empty';
      reasons.push('No leaf features or tasks: an empty group is never complete.');
    } else if (counts.deferred === leaves.size) {
      display = 'deferred';
    } else if (approvedStatuses.includes('failed')) display = 'failed';
    else if (approvedStatuses.includes('blocked')) display = 'blocked';
    else if (approvedStatuses.includes('in_progress')) display = 'in_progress';
    else if (approvedStatuses.includes('needs_review') || counts.proposed > 0) display = 'needs_review';
    else if (counts.approvedTotal > 0 && counts.approvedVerified === counts.approvedTotal && counts.proposed === 0) display = 'verified';
    else display = 'planned';
    reasons.push(`${counts.approvedVerified} / ${counts.approvedTotal} approved leaves verified; ${counts.proposed} proposed; ${counts.deferred} deferred.`);
    if (s.failed) reasons.push(`${s.failed} failed.`);
    if (s.blocked) reasons.push(`${s.blocked} blocked.`);
    out.set(g.id, { display, reasons, staleReview: false, freshReject: false, blockers: [], criteria: [], latestReview: null, counts });
  }
  return out;
}

export function countLeaves(p: Project, leafIds: string[], statuses: Map<string, NodeStatus>): Counts {
  const counts = emptyCounts();
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  for (const lid of leafIds) {
    const n = byId.get(lid);
    const st = statuses.get(lid);
    if (!n || !st || n.kind === 'group') continue;
    counts.byStatus[st.display]++;
    if (n.scope === 'approved') {
      counts.approvedTotal++;
      if (st.display === 'verified') counts.approvedVerified++;
    } else if (n.scope === 'proposed') counts.proposed++;
    else counts.deferred++;
  }
  return counts;
}

export function projectCounts(p: Project, statuses: Map<string, NodeStatus>): Counts & { ungrouped: number; leaves: number } {
  const leaves = p.nodes.filter((n) => n.kind !== 'group').map((n) => n.id);
  const contained = new Set(p.edges.filter((e) => e.type === 'contains').map((e) => e.target));
  const c = countLeaves(p, leaves, statuses);
  return { ...c, ungrouped: leaves.filter((l) => !contained.has(l)).length, leaves: leaves.length };
}

/** True when a node's discovery metadata marks it as uncertain (dashed styling). */
export function isUncertain(n: GraphNode): boolean {
  return n.discovery === 'inferred' || n.discovery === 'undocumented' || n.discovery === 'missing' || n.confidence === 'low';
}

export function discoveryTag(n: GraphNode): string | null {
  const parts: string[] = [];
  if (n.discovery) parts.push(n.discovery[0].toUpperCase() + n.discovery.slice(1));
  if (n.confidence) parts.push(`${n.confidence} confidence`);
  return parts.length ? parts.join(' · ') : null;
}
