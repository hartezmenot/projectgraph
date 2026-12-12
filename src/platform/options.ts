// Pure helpers for brainstorm option groups (ADR-036): groups whose title starts
// with "Option " are presented as pickable option tabs instead of loose canvas
// groups, so choosing one is tick + approve rather than hunting per-node controls.
import type { GraphNode, Project } from '../domain/types';

export interface OptionInfo {
  group: GraphNode;
  leaves: GraphNode[];
}

export function optionGroupsOf(project: Project): OptionInfo[] {
  const contains = new Map<string, string[]>();
  for (const e of project.edges) if (e.type === 'contains') contains.set(e.source, [...(contains.get(e.source) ?? []), e.target]);
  const descendantsOf = (rootId: string): GraphNode[] => {
    const seen = new Set<string>();
    const visit = (id: string) => {
      for (const c of contains.get(id) ?? []) {
        if (seen.has(c)) continue;
        seen.add(c);
        visit(c);
      }
    };
    visit(rootId);
    return project.nodes.filter((n) => seen.has(n.id) && n.kind !== 'group');
  };
  return project.nodes
    .filter((n) => n.kind === 'group' && /^option\s/i.test(n.title))
    .map((group) => ({ group, leaves: descendantsOf(group.id) }));
}

/** An option counts as picked once every leaf under it is scope-approved. */
export function isOptionApproved(info: OptionInfo): boolean {
  return info.leaves.length > 0 && info.leaves.every((n) => n.scope === 'approved');
}

export function appendDecisionNote(description: string, line: string): string {
  const trimmed = description.trimEnd();
  return trimmed ? `${trimmed}\n${line}` : line;
}
