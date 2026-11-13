// AT19 re-adoption (SKILL.md section 3.6), performed by the agent: start from the authoritative
// PROJECT.md, reuse every node ID, keep approved nodes, add only changes backed by new evidence.
// Writes ONLY <repo>/.projectgraph/proposals/PROJECT.proposed.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const repo = process.argv[2];
const AT = process.argv[3];
const md = readFileSync(join(repo, '.projectgraph', 'PROJECT.md'), 'utf8');
const start = md.indexOf('<!-- projectgraph:data:start -->');
const prefix = md.slice(0, start);
const project = JSON.parse(md.match(/```json\r?\n([\s\S]*?)\r?\n```/)[1]); // LF or CRLF

// Copied unchanged: id, title, revision, sourceRef, history, evidence, reviews, all existing nodes/edges.
const del = project.nodes.find((n) => n.id === 'notes-delete');
// New evidence on an APPROVED node: proposed as a change, which the editor must flag for the human.
del.criteria = [...del.criteria, { id: 'rejects-bad-id', text: 'Running notes delete with a non-numeric or unknown ID reports an error and removes nothing.' }];
del.inferenceEvidence = [...del.inferenceEvidence, 'store.remove(Number(args[0])): a non-numeric argument becomes NaN, matches no note, and the file is rewritten unchanged without any message'];

project.nodes.push({
  id: 'delete-input-validation', kind: 'task', title: 'Validate the delete argument',
  description: 'notes delete passes Number(args[0]) straight to store.remove; a non-numeric or unknown ID silently does nothing.',
  scope: 'proposed', workflow: 'planned', contentVersion: 1,
  criteria: [{ id: 'reports-bad-id', text: 'Inferred: a non-numeric or unknown ID prints an error and exits non-zero.' }],
  sourcePaths: ['src/cli.js', 'src/store.js'], position: { x: 820, y: 420 },
  implementation: 'absent', discovery: 'observed', confidence: 'high',
  inferenceEvidence: ["case 'delete' calls store.remove(Number(args[0])) with no check", 'store.remove filters by strict id equality'],
  sourceReferences: [{ path: 'src/cli.js', note: "case 'delete'" }],
});
project.edges.push({ id: 'contains-commands-delete-input-validation', type: 'contains', source: 'commands', target: 'delete-input-validation' });
project.edges.push({ id: 'dep-delete-input-validation-notes-delete', type: 'depends_on', source: 'delete-input-validation', target: 'notes-delete' });

const out = `${prefix}<!-- projectgraph:data:start -->\n\`\`\`json\n${JSON.stringify(project, null, 2)}\n\`\`\`\n<!-- projectgraph:data:end -->\n`;
writeFileSync(join(repo, '.projectgraph', 'proposals', 'PROJECT.proposed.md'), out);
console.log(`re-adoption proposal: base revision ${project.revision}, ${project.nodes.length} nodes (1 new), ${project.edges.length} edges; generated ${AT}`);
