// AT19 Adopt step, performed by the agent (Claude Opus 5.5) following skills/projectgraph/SKILL.md section 2.
// Writes ONLY into <repo>/.projectgraph/proposals/. Every claim below comes from reading the fixture files.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const repo = process.argv[2];
const AT = process.argv[3]; // UTC timestamp
const SOURCE_REF = process.argv[4]; // clean HEAD commit
const AGENT = 'Claude Opus 5.5 (ProjectGraph skill, AT19 run)';

const leaf = (o) => ({
  id: o.id, kind: o.kind ?? 'feature', title: o.title, description: o.description,
  scope: 'proposed', workflow: 'planned', contentVersion: 1,
  criteria: o.criteria, sourcePaths: o.sourcePaths ?? [], position: o.position,
  implementation: o.implementation, discovery: o.discovery, confidence: o.confidence,
  inferenceEvidence: o.inferenceEvidence, sourceReferences: o.sourceReferences,
});
const grp = (id, title, description, x, discovery, confidence, refs) => ({
  id, kind: 'group', title, description, scope: 'approved', workflow: 'planned', contentVersion: 1,
  criteria: [], sourcePaths: [], position: { x, y: 40 }, discovery, confidence,
  inferenceEvidence: [], sourceReferences: refs,
});
const README = { path: 'README.md', note: 'Commands section' };

const nodes = [
  grp('commands', 'Commands', 'User-facing CLI commands dispatched in src/cli.js.', 40, 'documented', 'high', [README]),
  grp('storage', 'Storage', 'Local JSON persistence used by every command.', 1100, 'observed', 'high', [{ path: 'src/store.js', note: '' }]),
  grp('quality', 'Quality', 'Tests and technical work items.', 1400, 'observed', 'high', [{ path: 'test/store.test.js', note: '' }]),
  leaf({ id: 'notes-add', title: 'Add a note', description: '`notes add <text>` joins the arguments and appends a note with the next numeric ID.',
    criteria: [{ id: 'adds-note', text: 'Running notes add with text stores a new note with an ID one greater than the last note.' }],
    sourcePaths: ['src/cli.js', 'src/store.js'], position: { x: 40, y: 220 }, implementation: 'present', discovery: 'documented', confidence: 'high',
    inferenceEvidence: ["case 'add' in src/cli.js calls store.add(args.join(' '))", 'store.add computes id = last id + 1 (or 1)'], sourceReferences: [README] }),
  leaf({ id: 'notes-list', title: 'List notes', description: '`notes list` prints `id<TAB>text` for every stored note.',
    criteria: [{ id: 'lists-notes', text: 'Every stored note is printed on its own line with its ID.' }],
    sourcePaths: ['src/cli.js'], position: { x: 300, y: 220 }, implementation: 'present', discovery: 'documented', confidence: 'high',
    inferenceEvidence: ["case 'list' iterates store.all()"], sourceReferences: [README] }),
  leaf({ id: 'notes-delete', title: 'Delete a note', description: '`notes delete <id>` removes the note with that numeric ID. There is no confirmation (TODO in source).',
    criteria: [{ id: 'deletes-by-id', text: 'Running notes delete with an existing ID removes only that note.' }],
    sourcePaths: ['src/cli.js', 'src/store.js'], position: { x: 560, y: 220 }, implementation: 'present', discovery: 'documented', confidence: 'high',
    inferenceEvidence: ["case 'delete' calls store.remove(Number(args[0]))", "comment 'TODO: confirm before deleting' in src/cli.js"], sourceReferences: [README] }),
  leaf({ id: 'notes-export', title: 'Export notes to Markdown', description: 'README documents `notes export <file>`, but src/cli.js has no export case; the command falls through to the usage message.',
    criteria: [{ id: 'exports-markdown', text: 'Inferred from README: notes export writes all notes to the named file as Markdown.' }],
    sourcePaths: [], position: { x: 820, y: 220 }, implementation: 'absent', discovery: 'missing', confidence: 'high',
    inferenceEvidence: ['README lists notes export <file>', "src/cli.js switch has cases add, list, delete, search only"], sourceReferences: [README, { path: 'src/cli.js', note: 'no export case' }] }),
  leaf({ id: 'notes-search', title: 'Search notes', description: '`notes search <text>` prints notes whose text contains the query. Present in code, not documented in README or the usage message.',
    criteria: [{ id: 'search-substring', text: 'Inferred: notes search prints only notes whose text contains the query (case-sensitive substring).' }],
    sourcePaths: ['src/cli.js'], position: { x: 40, y: 420 }, implementation: 'present', discovery: 'undocumented', confidence: 'high',
    inferenceEvidence: ["case 'search' with comment 'undocumented in README'", 'filter uses x.text.includes(query)'], sourceReferences: [{ path: 'src/cli.js', note: "case 'search'" }] }),
  leaf({ id: 'json-store', title: 'JSON file store', description: 'Notes are read from and written to ~/.notes.json (pretty-printed array of {id, text}). Missing file means an empty list.',
    criteria: [{ id: 'persists-json', text: 'Notes written by one command are read back by the next command from ~/.notes.json.' }],
    sourcePaths: ['src/store.js'], position: { x: 1100, y: 220 }, implementation: 'present', discovery: 'documented', confidence: 'high',
    inferenceEvidence: ["FILE = path.join(os.homedir(), '.notes.json')", 'load() returns [] when the file does not exist'], sourceReferences: [README, { path: 'AGENTS.md', note: 'storage format must not change without a migration' }] }),
  leaf({ id: 'delete-confirmation', kind: 'task', title: 'Confirm before deleting', description: 'Source TODO: ask for confirmation before notes delete removes a note.',
    criteria: [{ id: 'asks-confirm', text: 'Inferred: notes delete asks for confirmation before removing a note.' }],
    sourcePaths: ['src/cli.js'], position: { x: 560, y: 420 }, implementation: 'absent', discovery: 'planned', confidence: 'medium',
    inferenceEvidence: ["comment 'TODO: confirm before deleting' in src/cli.js"], sourceReferences: [{ path: 'src/cli.js', note: 'TODO comment' }] }),
  leaf({ id: 'usage-message', kind: 'task', title: 'Complete the usage message', description: "The default usage text lists only add|list|delete; it omits search (and the documented export).",
    criteria: [{ id: 'usage-lists-all', text: 'The usage message lists every supported command.' }],
    sourcePaths: ['src/cli.js'], position: { x: 300, y: 420 }, implementation: 'partial', discovery: 'observed', confidence: 'high',
    inferenceEvidence: ["default case prints 'usage: notes add|list|delete'"], sourceReferences: [{ path: 'src/cli.js', note: 'default case' }] }),
  leaf({ id: 'store-tests', kind: 'task', title: 'Behavioral tests for the store', description: 'test/store.test.js contains one placeholder test that only checks store.add is a function. Tests were listed, not run.',
    criteria: [{ id: 'tests-cover-crud', text: 'Tests exercise add, list and remove against a temporary notes file.' }],
    sourcePaths: ['test/store.test.js'], position: { x: 1400, y: 220 }, implementation: 'partial', discovery: 'observed', confidence: 'high',
    inferenceEvidence: ["single test 'placeholder: store exports functions'", "package.json test script: node --test test/"], sourceReferences: [{ path: 'package.json', note: 'scripts.test' }] }),
];

const contains = (g, c) => ({ id: `contains-${g}-${c}`, type: 'contains', source: g, target: c });
const dep = (a, b) => ({ id: `dep-${a}-${b}`, type: 'depends_on', source: a, target: b });
const edges = [
  ...['notes-add', 'notes-list', 'notes-delete', 'notes-export', 'notes-search', 'delete-confirmation', 'usage-message'].map((c) => contains('commands', c)),
  contains('storage', 'json-store'),
  contains('quality', 'store-tests'),
  ...['notes-add', 'notes-list', 'notes-delete', 'notes-search'].map((a) => dep(a, 'json-store')),
  dep('delete-confirmation', 'notes-delete'),
];

const project = {
  schemaVersion: 1, id: 'notes-cli', title: 'Notes CLI', revision: 0, sourceRef: SOURCE_REF, updatedAt: AT,
  viewport: { x: 0, y: 0, zoom: 1 }, nodes, edges, evidence: [], reviews: [], history: [],
};

const prefix = `# Notes CLI

Proposed baseline generated by ${AGENT} on ${AT.slice(0, 10)}; pending human review.

Purpose: a small command-line notes tool. Stack: Node.js CommonJS, no dependencies, JSON file storage in the user's home directory.

Adoption summary: read README.md, AGENTS.md, CLAUDE.md, package.json, src/cli.js, src/store.js and test/store.test.js at commit ${SOURCE_REF.slice(0, 7)} (clean working tree). Nothing was executed. All nodes are proposed; verification is empty.

`;
const json = JSON.stringify(project, null, 2);
const doc = `${prefix}<!-- projectgraph:data:start -->\n\`\`\`json\n${json}\n\`\`\`\n<!-- projectgraph:data:end -->\n`;

const dir = join(repo, '.projectgraph', 'proposals');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'PROJECT.proposed.md'), doc);
console.log(`wrote ${join(dir, 'PROJECT.proposed.md')}: ${nodes.length} nodes, ${edges.length} edges`);
const count = (k) => nodes.reduce((m, n) => ((m[n[k]] = (m[n[k]] ?? 0) + 1), m), {});
console.log('discovery:', JSON.stringify(count('discovery')), 'confidence:', JSON.stringify(count('confidence')));
