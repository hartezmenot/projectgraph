import { definitionChanges, normalizeVersions } from './revision';
import { deriveStatuses, STATUS_LABEL } from './status';
import type { GraphEdge, GraphNode, ProjectDocument } from './types';

export type SectionKey = 'definition' | 'discovery' | 'relationships' | 'evidence' | 'project' | 'narrative' | 'layout' | 'consequences';

export const SECTION_TITLES: Record<SectionKey, string> = {
  definition: 'Scope and definition',
  discovery: 'Discovery metadata',
  relationships: 'Relationships',
  evidence: 'Execution and evidence',
  project: 'Project fields',
  narrative: 'Narrative',
  layout: 'Layout',
  consequences: 'Versions and verification consequences',
};

export interface DiffItem {
  section: SectionKey;
  text: string;
  old?: string;
  new?: string;
  destructive?: boolean;
  nodeId?: string;
}

export interface DiffResult {
  items: DiffItem[];
  changedNodeIds: string[];
  /** true when nothing semantic changed (apply disabled) */
  empty: boolean;
}

const show = (v: unknown): string => (typeof v === 'string' ? v : JSON.stringify(v, null, 1));

function edgeLabel(e: GraphEdge): string {
  const arrow = e.type === 'related' ? '↔' : '→';
  return `${e.source} ${arrow} ${e.target} (${e.type}, id ${e.id})`;
}

function criteriaText(n: GraphNode): string {
  return n.criteria.map((c, k) => `${k + 1}. [${c.id}] ${c.text}`).join('\n') || '(none)';
}

export function diffDocuments(base: ProjectDocument, draft: ProjectDocument, markReviewed: ReadonlySet<string> = new Set()): DiffResult {
  const items: DiffItem[] = [];
  const changed = new Set<string>();
  const a = base.project;
  const b = draft.project;
  const baseById = new Map(a.nodes.map((n) => [n.id, n]));
  const draftById = new Map(b.nodes.map((n) => [n.id, n]));

  // project fields
  if (a.title !== b.title) items.push({ section: 'project', text: 'Project title changed', old: a.title, new: b.title });
  if (a.sourceRef !== b.sourceRef) {
    items.push({
      section: 'project',
      text: 'sourceRef changed: reviews and evidence bound to the old reference become stale (they are not rewritten).',
      old: a.sourceRef,
      new: b.sourceRef,
      destructive: true,
    });
  }

  // nodes
  for (const n of b.nodes) {
    const o = baseById.get(n.id);
    if (!o) {
      changed.add(n.id);
      items.push({
        section: 'definition',
        nodeId: n.id,
        text: `Added ${n.kind} "${n.title}" (${n.id}) with scope ${n.scope}, workflow ${n.workflow}`,
        new: `${n.description ? n.description + '\n' : ''}Criteria:\n${criteriaText(n)}${n.sourcePaths.length ? `\nSource paths: ${n.sourcePaths.join(', ')}` : ''}`,
      });
      continue;
    }
    const before = items.length;
    if (o.kind !== n.kind) items.push({ section: 'definition', nodeId: n.id, text: `${n.id}: kind`, old: o.kind, new: n.kind });
    if (o.title !== n.title) items.push({ section: 'definition', nodeId: n.id, text: `${n.id}: title`, old: o.title, new: n.title });
    if (o.description !== n.description) items.push({ section: 'definition', nodeId: n.id, text: `${n.id}: description`, old: o.description || '(empty)', new: n.description || '(empty)' });
    if (o.scope !== n.scope) {
      items.push({ section: 'definition', nodeId: n.id, text: `${n.id}: scope ${o.scope} → ${n.scope}`, old: o.scope, new: n.scope, destructive: o.scope === 'approved' });
    }
    if (o.workflow !== n.workflow) items.push({ section: 'evidence', nodeId: n.id, text: `${n.id}: workflow ${o.workflow} → ${n.workflow}`, old: o.workflow, new: n.workflow });
    if (JSON.stringify(o.criteria) !== JSON.stringify(n.criteria)) {
      const removed = o.criteria.filter((c) => !n.criteria.some((x) => x.id === c.id));
      items.push({
        section: 'definition',
        nodeId: n.id,
        text: `${n.id}: acceptance criteria${removed.length ? ` — REMOVED ${removed.map((c) => c.id).join(', ')}` : ''}`,
        old: criteriaText(o),
        new: criteriaText(n),
        destructive: removed.length > 0,
      });
    }
    if (JSON.stringify(o.sourcePaths) !== JSON.stringify(n.sourcePaths)) {
      items.push({ section: 'definition', nodeId: n.id, text: `${n.id}: source paths`, old: o.sourcePaths.join('\n') || '(none)', new: n.sourcePaths.join('\n') || '(none)' });
    }
    const disc: (keyof GraphNode)[] = ['implementation', 'discovery', 'confidence', 'inferenceEvidence', 'sourceReferences', 'lastReviewedAt'];
    for (const k of disc) {
      if (JSON.stringify(o[k]) !== JSON.stringify(n[k])) {
        items.push({ section: 'discovery', nodeId: n.id, text: `${n.id}: ${k}`, old: o[k] === undefined ? '(not set)' : show(o[k]), new: n[k] === undefined ? '(not set)' : show(n[k]) });
      }
    }
    if (markReviewed.has(n.id)) {
      items.push({ section: 'discovery', nodeId: n.id, text: `${n.id}: discovery metadata marked as reviewed by a human (lastReviewedAt = apply time)` });
    }
    if (o.position.x !== n.position.x || o.position.y !== n.position.y) {
      items.push({ section: 'layout', nodeId: n.id, text: `${n.id}: moved`, old: `(${o.position.x}, ${o.position.y})`, new: `(${n.position.x}, ${n.position.y})` });
    }
    if (items.length > before) changed.add(n.id);
  }
  for (const o of a.nodes) {
    if (draftById.has(o.id)) continue;
    changed.add(o.id);
    const ev = a.evidence.filter((e) => e.nodeId === o.id).length;
    const rv = a.reviews.filter((r) => r.nodeId === o.id).length;
    items.push({
      section: 'definition',
      nodeId: o.id,
      text: `DELETED ${o.kind} "${o.title}" (${o.id}) with ${ev} evidence record(s) and ${rv} review(s). Its ID is retired.`,
      destructive: true,
    });
  }

  // edges
  const key = (e: GraphEdge) => `${e.type}|${e.source}|${e.target}`;
  const aEdges = new Map(a.edges.map((e) => [key(e), e]));
  const bEdges = new Map(b.edges.map((e) => [key(e), e]));
  for (const [k, e] of bEdges) {
    if (!aEdges.has(k)) {
      items.push({ section: 'relationships', text: `Added relation ${edgeLabel(e)}` });
      if (e.type === 'depends_on') changed.add(e.source);
    }
  }
  for (const [k, e] of aEdges) {
    if (!bEdges.has(k)) {
      items.push({ section: 'relationships', text: `Removed relation ${edgeLabel(e)}`, destructive: true });
      if (e.type === 'depends_on' && draftById.has(e.source)) changed.add(e.source);
    }
  }

  // evidence and reviews (append-only in the UI)
  const aEv = new Set(a.evidence.map((e) => e.id));
  for (const e of b.evidence) {
    if (!aEv.has(e.id)) {
      changed.add(e.nodeId);
      items.push({
        section: 'evidence',
        nodeId: e.nodeId,
        text: `New ${e.result.toUpperCase()} evidence ${e.id} for ${e.nodeId} v${e.nodeVersion} @ ${e.sourceRef} (${e.method}), criteria ${e.criterionIds.join(', ')}, recorded by ${e.recordedBy}`,
        new: e.summary + (e.artifact ? `\nArtifact: ${e.artifact}` : ''),
      });
    }
  }
  const draftEvidence = new Set(b.evidence.map((e) => e.id));
  for (const e of a.evidence) {
    if (!draftEvidence.has(e.id)) items.push({ section: 'evidence', nodeId: e.nodeId, text: `Evidence ${e.id} removed (node deleted)`, destructive: true });
  }
  const aRv = new Set(a.reviews.map((r) => r.id));
  for (const r of b.reviews) {
    if (!aRv.has(r.id)) {
      changed.add(r.nodeId);
      items.push({
        section: 'evidence',
        nodeId: r.nodeId,
        text: `New human review ${r.id}: ${r.decision.toUpperCase()} ${r.nodeId} v${r.nodeVersion} @ ${r.sourceRef} by recorded reviewer ${r.reviewedBy}`,
        new: r.notes,
      });
    }
  }
  const draftReviews = new Set(b.reviews.map((r) => r.id));
  for (const r of a.reviews) {
    if (!draftReviews.has(r.id)) items.push({ section: 'evidence', nodeId: r.nodeId, text: `Review ${r.id} removed (node deleted)`, destructive: true });
  }

  // narrative
  if (base.prefix !== draft.prefix) items.push({ section: 'narrative', text: 'Narrative before the data block changed', old: base.prefix, new: draft.prefix });
  if (base.suffix !== draft.suffix) items.push({ section: 'narrative', text: 'Narrative after the data block changed', old: base.suffix, new: draft.suffix });

  // layout
  if (a.viewport.x !== b.viewport.x || a.viewport.y !== b.viewport.y || a.viewport.zoom !== b.viewport.zoom) {
    items.push({ section: 'layout', text: 'Viewport changed', old: show(a.viewport), new: show(b.viewport) });
  }

  const empty = items.length === 0;

  // consequences
  if (!empty) {
    const normalized = normalizeVersions(a, b);
    for (const n of normalized.nodes) {
      const o = baseById.get(n.id);
      if (o && n.contentVersion !== o.contentVersion) {
        const why = definitionChanges(a, o, b, draftById.get(n.id)!).join(', ');
        items.push({ section: 'consequences', nodeId: n.id, text: `${n.id}: contentVersion ${o.contentVersion} → ${n.contentVersion} (${why}); existing evidence and reviews become stale.`, destructive: true });
      }
    }
    const sa = deriveStatuses(a);
    const sb = deriveStatuses(normalized);
    for (const n of normalized.nodes) {
      const before = sa.get(n.id)?.display;
      const after = sb.get(n.id)?.display;
      if (before && after && before !== after) {
        items.push({
          section: 'consequences',
          nodeId: n.id,
          text: `${n.id}: status ${STATUS_LABEL[before]} → ${STATUS_LABEL[after]}`,
          destructive: before === 'verified',
        });
      }
    }
  }

  return { items, changedNodeIds: [...changed].sort(), empty };
}

export function diffSummaryText(d: DiffResult, max = 20_000): string {
  const lines: string[] = [];
  for (const it of d.items) {
    let line = `- [${SECTION_TITLES[it.section]}] ${it.text}`;
    if (it.old !== undefined || it.new !== undefined) {
      const o = (it.old ?? '').replace(/\s+/g, ' ').slice(0, 160);
      const nn = (it.new ?? '').replace(/\s+/g, ' ').slice(0, 160);
      if (it.old !== undefined) line += ` | old: ${o}`;
      if (it.new !== undefined) line += ` | new: ${nn}`;
    }
    lines.push(line);
  }
  let text = lines.join('\n');
  if (text.length > max) {
    const kept: string[] = [];
    let len = 0;
    for (const l of lines) {
      if (len + l.length + 1 > max - 80) break;
      kept.push(l);
      len += l.length + 1;
    }
    text = `${kept.join('\n')}\n- … ${lines.length - kept.length} further change(s) not listed in this summary.`;
  }
  return text || '- No changes.';
}
