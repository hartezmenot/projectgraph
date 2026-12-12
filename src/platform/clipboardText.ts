// Pure text builder for the copy-node-to-chat bridge (ADR-028).
// The editor has no chat/MCP of its own by design (offline single file, no runtime);
// instead one copied rectangle becomes a self-contained brief the human pastes into
// whatever agent chat they already use (OpenCode, Claude, …) with their instruction.
import type { NodeStatus } from '../domain/status';
import { STATUS_LABEL } from '../domain/status';
import type { Project } from '../domain/types';

function relLine(project: Project, otherId: string, verb: string): string {
  const other = project.nodes.find((n) => n.id === otherId);
  return other ? `${verb}: ${other.title} (${other.id})` : `${verb}: ${otherId}`;
}

export function formatNodeForChat(project: Project, nodeId: string, status?: NodeStatus): string {
  const node = project.nodes.find((n) => n.id === nodeId);
  if (!node) return '';
  const lines: string[] = [];
  lines.push(`ProjectGraph node to review: "${node.title}" (${node.id})`);
  lines.push(`Project: ${project.title} (${project.id}) · revision ${project.revision} · sourceRef ${project.sourceRef}`);
  const display = status ? STATUS_LABEL[status.display] : 'unknown';
  lines.push(
    `Kind: ${node.kind} · Scope: ${node.scope}${node.scope === 'proposed' ? ' (awaiting human approval)' : ''} · Workflow: ${node.workflow} · Display status: ${display} · contentVersion ${node.contentVersion}`,
  );
  if (node.description.trim()) lines.push('', 'Description:', node.description.trim());
  lines.push('', 'Acceptance criteria:');
  if (node.criteria.length === 0) lines.push('- (none)');
  else for (const c of node.criteria) lines.push(`- ${c.id}: ${c.text}`);
  if (node.sourcePaths.length) lines.push('', `Source paths: ${node.sourcePaths.join(', ')}`);
  const rels: string[] = [];
  for (const e of project.edges) {
    if (e.type === 'depends_on' && e.source === node.id) rels.push(relLine(project, e.target, 'Depends on (must be verified first)'));
    if (e.type === 'depends_on' && e.target === node.id) rels.push(relLine(project, e.source, 'Needed by'));
    if (e.type === 'contains' && e.source === node.id) rels.push(relLine(project, e.target, 'Contains'));
    if (e.type === 'contains' && e.target === node.id) rels.push(relLine(project, e.source, 'Contained in'));
    if (e.type === 'related') {
      if (e.source === node.id) rels.push(relLine(project, e.target, 'Related'));
      if (e.target === node.id) rels.push(relLine(project, e.source, 'Related'));
    }
  }
  if (rels.length) lines.push('', ...rels.map((r) => `${r}`));
  if (status && status.reasons.length) lines.push('', `Why this status: ${status.reasons.join(' ')}`);
  lines.push(
    '',
    'Instruction for the agent: <write your change here, e.g. "wire this to X; do not recreate Y, just connect it">',
    'Read .projectgraph/PROJECT.md at the revision above before editing; propose changes, do not silently rewrite approved work.',
  );
  return lines.join('\n');
}

/**
 * Brainstorm-request file written from the standalone note box (ADR-039): the user
 * invoked brainstorming with no chat prompt, typed here instead, and the waiting
 * agent wakes reading exactly this file. No node selection is required.
 */
export function formatBrainstormRequest(
  project: { id: string; title: string; revision: number; sourceRef: string } | null,
  text: string,
  selected?: { id: string; title: string } | null,
): string {
  return [
    '# Brainstorm request',
    '',
    project
      ? `Project: ${project.title} (${project.id}) · revision ${project.revision} · sourceRef ${project.sourceRef}`
      : 'Project: (none open in the editor yet — start screen note)',
    `Selected in editor: ${selected ? `${selected.title} (${selected.id})` : 'none picked yet'}`,
    '',
    "User's prompt:",
    text.trim(),
    '',
    'Agent instructions (ProjectGraph brainstorm gate):',
    '- Brainstorm GRAPH FIRST: settle this request as 2+ options in the graph where there is a real fork (Option A/B groups with tradeoffs + picking guide), or one proposed blueprint when there is no fork.',
    '- Write/update the proposal under .projectgraph/proposals/, run check-project, regenerate + open the opener, then wait for approval again (wait-approval.mjs). Do not implement unapproved scope.',
    '- Move this request file to proposals/agent-requests/done/ after the proposal is written.',
    '',
  ].join('\n');
}

/**
 * Agent-request file written from the inspector's Ask-the-agent box (ADR-033).
 * Clicking a node already selected its context; this wraps the brief plus the
 * human's typed instruction into a durable file the agent picks up on its next
 * check — graph changes first, implementation only after human acceptance.
 */
export function formatAgentRequest(project: Project, nodeId: string, instruction: string, status?: NodeStatus): string {
  const node = project.nodes.find((n) => n.id === nodeId);
  if (!node) return '';
  return [
    `# Agent request — "${node.title}" (${node.id})`,
    '',
    `Written from ProjectGraph by the human for node \`${node.id}\` (project ${project.id}, revision ${project.revision}, sourceRef ${project.sourceRef}).`,
    '',
    'Requested change:',
    instruction.trim(),
    '',
    'Node brief (as selected in the editor):',
    formatNodeForChat(project, nodeId, status),
    '',
    'Agent instructions (ProjectGraph skill, brainstorm/Ask flow):',
    '- Change the GRAPH FIRST: write/update a proposal under .projectgraph/proposals/ for this request. Do not implement code changes for it until the human accepts the proposal in the editor (PROJECT.md revision/sourceRef moving past the snapshot above is how you will see acceptance on your next check).',
    '- Do not recreate nodes that already exist; wire to them. Do not approve scope yourself.',
    '- After writing the proposal, move this request file into .projectgraph/proposals/agent-requests/done/ so it is not processed twice.',
    '',
  ].join('\n');
}
