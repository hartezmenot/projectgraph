import type { GraphNode, Project } from './types';

export function outgoingDeps(p: Project, nodeId: string): string[] {
  return p.edges.filter((e) => e.type === 'depends_on' && e.source === nodeId).map((e) => e.target).sort();
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Fields whose change means the node's accepted definition changed (DATA_FORMAT "Change and revision rules"). */
export function definitionChanges(base: Project, a: GraphNode, draft: Project, b: GraphNode): string[] {
  const out: string[] = [];
  if (a.kind !== b.kind) out.push('kind');
  if (a.title !== b.title) out.push('title');
  if (a.description !== b.description) out.push('description');
  if (!sameJson(a.criteria, b.criteria)) out.push('criteria');
  if (!sameJson(a.sourcePaths, b.sourcePaths)) out.push('sourcePaths');
  if (!sameJson(outgoingDeps(base, a.id), outgoingDeps(draft, b.id))) out.push('prerequisites');
  return out;
}

/** Returns a copy of draft with contentVersion computed against base: +1 exactly once per apply when the definition changed. */
export function normalizeVersions(base: Project, draft: Project): Project {
  const baseById = new Map(base.nodes.map((n) => [n.id, n]));
  return {
    ...draft,
    nodes: draft.nodes.map((n) => {
      const a = baseById.get(n.id);
      if (!a) return { ...n, contentVersion: 1 };
      const changed = definitionChanges(base, a, draft, n).length > 0;
      return { ...n, contentVersion: changed ? a.contentVersion + 1 : a.contentVersion };
    }),
  };
}

export function nowUtc(date: Date = new Date()): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}
