// Read-only ProjectGraph project checker for coding agents (ADR-027 follow-up).
//
//   node check-project.mjs [--project <PROJECT.md|dir>] [--repo <root>] [--json]
//
// The editor is the authority for strict validation (envelope, duplicate JSON keys,
// full schema). This script is the fast pre-check an agent runs *before* generating
// an openable copy or asking the human to open anything, so a broken file produces
// "evidence[56].id duplicates ev-air-ring — rename the later record" instead of a
// mysterious "not supported / wrong file" error in the browser. It additionally
// checks the filesystem truths the editor deliberately never touches: sourcePaths
// exist, sourceRef still matches git HEAD, and any existing openable copy is fresh.
//
// Exit code: 0 = no failures (warnings allowed), 1 = failures found.
// Output is human-readable by default; --json prints one machine-readable object.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';

const START = '<!-- projectgraph:data:start -->';
const END = '<!-- projectgraph:data:end -->';
const MAX_BYTES = 2_097_152;
const ROOT_FIELDS = ['schemaVersion', 'id', 'title', 'revision', 'sourceRef', 'updatedAt', 'viewport', 'nodes', 'edges', 'evidence', 'reviews', 'history'];
const NODE_FIELDS = ['id', 'kind', 'title', 'description', 'scope', 'workflow', 'contentVersion', 'criteria', 'sourcePaths', 'position', 'implementation', 'discovery', 'confidence', 'inferenceEvidence', 'sourceReferences', 'lastReviewedAt'];

const args = process.argv.slice(2);
const opts = { json: false };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--help' || a === '-h') {
    console.log('Usage: node check-project.mjs [--project <PROJECT.md|project root>] [--repo <root>] [--json]');
    process.exit(0);
  } else if (a === '--json') opts.json = true;
  else if (a === '--project' || a === '--repo') {
    const v = args[++i];
    if (!v) failArg(`${a} needs a value.`);
    opts[a.slice(2)] = v;
  } else failArg(`Unknown argument "${a}". Use --help.`);
}
function failArg(m) {
  console.error(`check-project: ${m}`);
  process.exit(2);
}

function locateProject() {
  if (opts.project) {
    const p = resolve(opts.project);
    if (p.toLowerCase().endsWith('.md')) return p;
    for (const cand of [join(p, '.projectgraph', 'PROJECT.md'), join(p, 'PROJECT.md')]) if (existsSync(cand)) return cand;
    return join(p, '.projectgraph', 'PROJECT.md'); // will report as missing below
  }
  for (const cand of [join(process.cwd(), '.projectgraph', 'PROJECT.md'), join(process.cwd(), 'PROJECT.md')]) {
    if (existsSync(cand)) return cand;
  }
  return join(process.cwd(), '.projectgraph', 'PROJECT.md');
}

const projectPath = locateProject();
const parentDir = dirname(projectPath);
// Repo root is the folder containing .projectgraph/ when the file lives under it
// (including proposals/*.md); otherwise the file's own folder.
const pathParts = parentDir.split(sep);
const pgIdx = pathParts.indexOf('.projectgraph');
const inferredRoot = pgIdx > 0 ? pathParts.slice(0, pgIdx).join(sep) || sep : parentDir;
const repoRoot = resolve(opts.repo ?? inferredRoot);

const fails = [];
const warnings = [];
const info = {};
const fail = (m) => fails.push(m);
const warn = (m) => warnings.push(m);

let text = null;
let data = null;

if (!existsSync(projectPath)) {
  fail(`Project file not found: ${projectPath} (looked for .projectgraph/PROJECT.md under the given root)`);
} else {
  const bytes = readFileSync(projectPath);
  info.bytes = bytes.length;
  if (bytes.length > MAX_BYTES) fail(`File is ${bytes.length} bytes; the limit is ${MAX_BYTES}.`);
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    fail('File is not valid UTF-8.');
  }
}

if (text != null) {
  const count = (n) => text.split(n).length - 1;
  if (count(START) !== 1 || count(END) !== 1) {
    fail('Envelope markers must each occur exactly once (<!-- projectgraph:data:start / end -->).');
  } else {
    const block = text.slice(text.indexOf(START) + START.length, text.indexOf(END));
    const fence = block.match(/```json\r?\n([\s\S]*?)\r?\n```/);
    if (!fence) fail('No fenced ```json block found between the envelope markers.');
    else {
      try {
        data = JSON.parse(fence[1]);
      } catch (e) {
        fail(`JSON in data block does not parse: ${e.message}`);
      }
    }
  }
}

function duplicates(items, label, key = (x) => x.id) {
  const seen = new Map();
  items.forEach((x, i) => {
    const k = key(x);
    if (seen.has(k)) fail(`${label}[${i}].id duplicates ${label}[${seen.get(k)}].id "${k}".`);
    else seen.set(k, i);
  });
}

function findCycles(edges, type, label) {
  const adj = new Map();
  for (const e of edges.filter((x) => x.type === type)) adj.set(e.source, [...(adj.get(e.source) ?? []), e.target]);
  const state = new Map(); // 1 = visiting, 2 = done
  const visit = (n, trail) => {
    if (state.get(n) === 2) return;
    if (state.get(n) === 1) {
      fail(`${label} cycle detected: ${[...trail, n].join(' -> ')}.`);
      return;
    }
    state.set(n, 1);
    for (const m of adj.get(n) ?? []) visit(m, [...trail, n]);
    state.set(n, 2);
  };
  for (const n of adj.keys()) visit(n, []);
}

if (data) {
  if (data.schemaVersion !== 1) {
    fail(`Unsupported schemaVersion ${JSON.stringify(data.schemaVersion)} — this editor supports schema 1. The file may come from a newer/other tool or be the wrong file.`);
  }
  for (const f of ROOT_FIELDS) if (!(f in data)) fail(`Root field "${f}" is missing.`);
  for (const k of Object.keys(data)) if (!ROOT_FIELDS.includes(k)) fail(`Unknown root field "${k}" (the editor rejects unknown fields).`);

  const nodes = Array.isArray(data.nodes) ? data.nodes : [];
  const edges = Array.isArray(data.edges) ? data.edges : [];
  const evidence = Array.isArray(data.evidence) ? data.evidence : [];
  const reviews = Array.isArray(data.reviews) ? data.reviews : [];
  if (!Array.isArray(data.nodes)) fail('"nodes" is not an array.');
  info.projectId = data.id;
  info.revision = data.revision;
  info.sourceRef = data.sourceRef;
  info.counts = {
    nodes: nodes.length,
    groups: nodes.filter((n) => n.kind === 'group').length,
    leaves: nodes.filter((n) => n.kind !== 'group').length,
    edges: edges.length,
    evidence: evidence.length,
    evidencePass: evidence.filter((e) => e.result === 'pass').length,
    evidenceFail: evidence.filter((e) => e.result === 'fail').length,
    reviews: reviews.length,
    approvedLeaves: nodes.filter((n) => n.kind !== 'group' && n.scope === 'approved').length,
    approvedWithoutCriteria: nodes.filter((n) => n.kind !== 'group' && n.scope === 'approved' && (!Array.isArray(n.criteria) || n.criteria.length === 0)).map((n) => n.id),
  };

  duplicates(nodes, 'nodes');
  duplicates(edges, 'edges');
  duplicates(evidence, 'evidence');
  duplicates(reviews, 'reviews');

  const byId = new Map(nodes.map((n) => [n.id, n]));
  for (const [i, n] of nodes.entries()) {
    for (const k of Object.keys(n)) if (!NODE_FIELDS.includes(k)) fail(`nodes[${i}] ("${n.id}") has unknown field "${k}".`);
    if (Array.isArray(n.criteria)) duplicates(n.criteria, `nodes[${i}].criteria`);
    if (n.kind === 'group') {
      if ((n.criteria ?? []).length > 0) fail(`Group "${n.id}" must have no criteria.`);
      if ((n.sourcePaths ?? []).length > 0) fail(`Group "${n.id}" must have no sourcePaths.`);
      if ('implementation' in n) fail(`Group "${n.id}" must not carry "implementation" (discovery metadata only).`);
    }
  }
  edges.forEach((e, i) => {
    if (!byId.has(e.source)) fail(`edges[${i}] source "${e.source}" does not exist.`);
    if (!byId.has(e.target)) fail(`edges[${i}] target "${e.target}" does not exist.`);
    if (e.source === e.target) fail(`edges[${i}] is a self-edge.`);
    if (e.type === 'related' && e.source > e.target) fail(`edges[${i}] related edge is not in canonical order (smaller id first).`);
    if (e.type === 'depends_on') {
      if (byId.get(e.source)?.kind === 'group' || byId.get(e.target)?.kind === 'group') fail(`edges[${i}] depends_on must connect leaves, not groups.`);
    }
    if (e.type === 'contains' && byId.get(e.source) && byId.get(e.source).kind !== 'group') fail(`edges[${i}] contains source "${e.source}" is not a group.`);
  });
  findCycles(edges, 'contains', 'contains');
  findCycles(edges, 'depends_on', 'depends_on');

  const evById = new Map(evidence.map((e) => [e.id, e]));
  evidence.forEach((e, i) => {
    const node = byId.get(e.nodeId);
    if (!node) fail(`evidence[${i}] ("${e.id}") references missing node "${e.nodeId}".`);
    else if (node.kind === 'group') fail(`evidence[${i}] ("${e.id}") is on a group; groups carry no evidence.`);
    else if (typeof e.nodeVersion === 'number' && e.nodeVersion > node.contentVersion) fail(`evidence[${i}] ("${e.id}") nodeVersion ${e.nodeVersion} is ahead of the node's contentVersion ${node.contentVersion}.`);
  });
  reviews.forEach((r, i) => {
    for (const eid of r.evidenceIds ?? []) {
      const ev = evById.get(eid);
      if (!ev) fail(`reviews[${i}] ("${r.id}") references missing evidence "${eid}".`);
      else if (ev.nodeId !== r.nodeId || ev.nodeVersion !== r.nodeVersion || ev.sourceRef !== r.sourceRef) {
        fail(`reviews[${i}] ("${r.id}") cites evidence "${eid}" with a different node/version/sourceRef.`);
      }
    }
    if (r.decision === 'verify' && !(r.evidenceIds ?? []).length) fail(`reviews[${i}] ("${r.id}") says verify with no evidence.`);
  });

  if (data.sourceRef === 'unversioned') warn('sourceRef is "unversioned": planning only — no node can be Verified until a real snapshot ref is recorded and applied.');
  for (const id of info.counts.approvedWithoutCriteria) warn(`Approved leaf "${id}" has no acceptance criteria and cannot be Verified.`);

  // Filesystem truth (agent-side only; the editor never checks this).
  const referenced = [];
  for (const n of nodes) {
    for (const p of n.sourcePaths ?? []) referenced.push(p);
    for (const r of n.sourceReferences ?? []) if (r && typeof r.path === 'string') referenced.push(r.path);
  }
  const missing = [...new Set(referenced.filter((p) => !existsSync(join(repoRoot, p))))];
  info.missingSourcePaths = missing;
  if (missing.length) {
    warn(`${missing.length} referenced source path(s) do not exist under ${repoRoot}: ${missing.slice(0, 10).join(', ')}${missing.length > 10 ? ', …' : ''}`);
  }

  // Agent activity (ADR-034): the live side-panel feed — node must exist, touched
  // files should exist and belong to approved scope (drift beyond that is a warning).
  const activityPath = join(parentDir, 'proposals', 'agent-activity.md');
  if (existsSync(activityPath)) {
    const actText = readFileSync(activityPath, 'utf8');
    const grab = (re) => actText.match(re)?.[1]?.trim().replace(/\*\*$/g, '') ?? null;
    const actNode = (grab(/^[-*]?\s*Node:\s*(.+)$/im) ?? '').split(/\s+/)[0] || null;
    const actStatus = grab(/^[-*]?\s*Status:\s*(.+)$/im);
    const touchedRaw = grab(/^[-*]?\s*Touched:\s*(.+)$/im) ?? '';
    const touched = touchedRaw.replace(/^\[/, '').replace(/\]$/, '').split(',').map((s) => s.trim().replace(/^`|`$/g, '')).filter(Boolean);
    info.activity = { status: actStatus, nodeId: actNode, touched };
    if (actNode && !byId.has(actNode)) warn(`agent-activity.md references node "${actNode}" which does not exist in the graph.`);
    const approvedPaths = new Set(nodes.filter((n) => n.scope === 'approved').flatMap((n) => n.sourcePaths ?? []));
    const outside = touched.filter((f) => !approvedPaths.has(f));
    if (outside.length) warn(`agent-activity touched file(s) outside every approved node's sourcePaths (possible drift): ${outside.slice(0, 10).join(', ')}${outside.length > 10 ? ', …' : ''}`);
    const touchedMissing = touched.filter((f) => !existsSync(join(repoRoot, f)));
    if (touchedMissing.length) warn(`agent-activity touched file(s) not found on disk: ${touchedMissing.slice(0, 10).join(', ')}${touchedMissing.length > 10 ? ', …' : ''}`);
  }

  // sourceRef vs git, when this repo root is itself a git checkout top level.
  // (A project nested inside a larger repo would otherwise be judged against the parent.)
  const git = (gitArgs) => {
    const r = spawnSync('git', ['-C', repoRoot, ...gitArgs], { encoding: 'utf8' });
    return r.status === 0 ? r.stdout.trim() : null;
  };
  const toplevel = git(['rev-parse', '--show-toplevel']);
  const samePath = (a, b) => {
    try {
      return realpathSync(a) === realpathSync(b);
    } catch {
      return a === b;
    }
  };
  const head = toplevel && samePath(toplevel, repoRoot) ? git(['rev-parse', 'HEAD']) : null;
  if (head) {
    info.gitHead = head;
    const dirtyLines = (git(['status', '--porcelain']) ?? '')
      .split('\n')
      .filter(Boolean)
      .filter((l) => !l.endsWith('projectgraph-open.html'));
    info.gitDirtyFiles = dirtyLines.length;
    if (dirtyLines.length) warn(`Working tree is dirty (${dirtyLines.length} entries) — a commit sourceRef cannot describe uncommitted code. First: ${dirtyLines.slice(0, 3).join('; ')}`);
    if (/^[0-9a-f]{40}$/i.test(data.sourceRef ?? '')) {
      if (data.sourceRef === head) info.sourceRefMatchesHead = true;
      else if (git(['cat-file', '-e', `${data.sourceRef}^{commit}`]) !== null) warn(`sourceRef ${data.sourceRef.slice(0, 12)}… is not HEAD (${head.slice(0, 12)}…) — evidence is bound to an older snapshot.`);
      else warn(`sourceRef ${data.sourceRef.slice(0, 12)}… was not found in this repository (other remote, shallow clone, or wrong repo).`);
    } else if (data.sourceRef !== 'unversioned') {
      info.sourceRefMatchesHead = null;
    }
  }

  // Openable-copy freshness: decode the embedded payload and compare byte-for-byte.
  const openerPath = join(repoRoot, 'projectgraph-open.html');
  if (existsSync(openerPath)) {
    const html = readFileSync(openerPath, 'utf8');
    const m = html.match(/<script type="text\/plain" id="projectgraph-embedded-project">([\s\S]*?)<\/script>/);
    if (!m) warn('projectgraph-open.html exists but has no embedded-project block — regenerate it with make-openable.mjs.');
    else if (m[1].trim() === 'null') warn('projectgraph-open.html embeds no project (stock editor copy) — regenerate it with make-openable.mjs.');
    else {
      try {
        const embeddedText = JSON.parse(m[1].trim());
        if (embeddedText === text) info.opener = 'fresh';
        else warn('projectgraph-open.html is STALE — its embedded snapshot differs from PROJECT.md on disk. Regenerate it (make-openable.mjs) before trusting it.');
      } catch {
        warn('projectgraph-open.html embedded payload could not be decoded — regenerate it with make-openable.mjs.');
      }
    }
  }
}

const report = {
  project: projectPath,
  repo: repoRoot,
  ok: fails.length === 0,
  fails,
  warnings,
  info,
};

if (opts.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`ProjectGraph check — ${projectPath}`);
  if (data) console.log(`  project ${data.id ?? '?'} · revision ${data.revision ?? '?'} · sourceRef ${data.sourceRef ?? '?'}`);
  if (info.counts) {
    console.log(`  nodes ${info.counts.nodes} (${info.counts.groups} groups, ${info.counts.leaves} leaves) · edges ${info.counts.edges} · evidence ${info.counts.evidence} (${info.counts.evidencePass} pass / ${info.counts.evidenceFail} fail) · reviews ${info.counts.reviews}`);
  }
  for (const f of fails) console.log(`  [FAIL] ${f}`);
  for (const w of warnings) console.log(`  [WARN] ${w}`);
  if (!fails.length && !warnings.length) console.log('  [OK] No problems found by this pre-check.');
  if (!fails.length && warnings.length) console.log(`  [OK-with-warnings] ${warnings.length} warning(s); strict validation is the editor's verdict on open.`);
  if (fails.length) console.log(`  [FAIL] ${fails.length} problem(s) — fix these before generating/opening an openable copy; the editor will reject this file.`);
  console.log('  Note: strict envelope/schema/duplicate-key validation happens in the editor on open; this pre-check covers structure, references, cycle, sourcePath, sourceRef, and opener-freshness facts.');
}
process.exit(fails.length ? 1 : 0);
