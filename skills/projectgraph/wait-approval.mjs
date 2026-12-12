// Blocks until the human approves in ProjectGraph (ADR-038).
//
//   node wait-approval.mjs [--mode approval|request] [--project <root|PROJECT.md>] [--timeout-ms <n>] [--poll-ms <n>]
//
// Modes: approval (default, below) | request — exit 0 printing the first NEW
// proposals/agent-requests/*.md (or fresh Downloads request-*.md), for the
// no-prompt brainstorm flow: agent opens the editor, human writes the request
// in the note box, agent wakes and reads it from this printout.
//
// Agent workflow: start this in a background shell BEFORE opening the editor for
// the human, then open the opener and end your turn. The human approves in the
// editor and presses Apply / Apply & download. This script exits 0 when either:
//   - the editor-written approval marker appears in proposals/approvals/ AND
//     PROJECT.md on disk has advanced past the baseline revision, or
//   - PROJECT.md on disk (placed by the human) or a fresh PROJECT*.md download
//     in ~/Downloads has a revision greater than the baseline.
// Printout is the wake-up evidence: read it, verify the revision, then implement
// approved scope only. Exit 2 = timeout (human may still be reviewing).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve, sep } from 'node:path';

const args = process.argv.slice(2);
const opts = { pollMs: 1500, timeoutMs: 0, downloads: join(homedir(), 'Downloads'), mode: 'approval' };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--help' || a === '-h') {
    console.log('Usage: node wait-approval.mjs [--mode approval|request] [--project <root|PROJECT.md>] [--timeout-ms <n>] [--poll-ms <n>] [--downloads <dir>]');
    process.exit(0);
  } else if (a === '--mode') {
    const v = args[++i];
    if (v !== 'approval' && v !== 'request') { console.error('wait-approval: --mode must be approval or request'); process.exit(2); }
    opts.mode = v;
  } else if (a === '--project' || a === '--timeout-ms' || a === '--poll-ms' || a === '--downloads') {
    const v = args[++i];
    if (!v) { console.error(`wait-approval: ${a} needs a value`); process.exit(2); }
    if (a === '--project') opts.project = v;
    else if (a === '--downloads') opts.downloads = v;
    else opts[a === '--timeout-ms' ? 'timeoutMs' : 'pollMs'] = Number(v);
  } else {
    console.error(`wait-approval: unknown argument "${a}" (try --help)`);
    process.exit(2);
  }
}

function locateProjectFile() {
  const start = resolve(opts.project ?? process.cwd());
  if (start.toLowerCase().endsWith('.md')) {
    if (existsSync(start)) {
      // A proposal file's baseline is its sibling authoritative PROJECT.md.
      if (basename(dirname(start)) === 'proposals') {
        const sibling = join(dirname(dirname(start)), 'PROJECT.md');
        if (existsSync(sibling)) return sibling;
      }
      return start;
    }
    return start;
  }
  for (const cand of [join(start, '.projectgraph', 'PROJECT.md'), join(start, 'PROJECT.md')]) if (existsSync(cand)) return cand;
  return join(start, '.projectgraph', 'PROJECT.md');
}

function parseRevision(text) {
  const block = text.match(/```json\r?\n([\s\S]*?)\r?\n```/)?.[1] ?? text;
  const m = block.match(/"revision"\s*:\s*(\d+)/);
  return m ? Number(m[1]) : null;
}

const projectFile = locateProjectFile();
const parentDir = dirname(projectFile);
const parts = parentDir.split(sep);
const pgIdx = parts.indexOf('.projectgraph');
const repoRoot = pgIdx > 0 ? parts.slice(0, pgIdx).join(sep) || sep : parentDir;
const approvalsDir = join(repoRoot, '.projectgraph', 'proposals', 'approvals');
const requestsDir = join(repoRoot, '.projectgraph', 'proposals', 'agent-requests');

function readRevision(file) {
  try {
    return parseRevision(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}
function listApprovals() {
  try {
    return readdirSync(approvalsDir).filter((f) => f.toLowerCase().endsWith('.md'));
  } catch {
    return [];
  }
}

function listRequests(dir) {
  try {
    return readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.md'));
  } catch {
    return [];
  }
}

const baseline = readRevision(projectFile) ?? 0;
const knownApprovals = new Set(listApprovals());
const knownRequests = new Set(listRequests(requestsDir));
const startMs = Date.now();
const deadline = opts.timeoutMs > 0 ? startMs + opts.timeoutMs : Infinity;
let markerSeen = false;
let markerText = '';
let lastBeat = 0;

if (opts.mode === 'request') {
  console.log(`wait-approval: waiting for a brainstorm/agent request in ${requestsDir} (project: ${projectFile})`);
} else {
  console.log(`wait-approval: waiting for human approval beyond revision ${baseline} (project: ${projectFile})`);
}
console.log(`wait-approval: watching ${opts.mode === 'request' ? requestsDir : approvalsDir} and downloads in ${opts.downloads}${opts.timeoutMs ? ` (timeout ${opts.timeoutMs}ms)` : ''}`);

function finish(kind, detail) {
  if (markerText) {
    console.log('----- approval marker -----');
    console.log(markerText);
    console.log('----- end marker -----');
  }
  console.log(`wait-approval: APPROVED ${kind} — ${detail}`);
  console.log('wait-approval: verify PROJECT.md on disk is at the approved revision, update proposals/agent-activity.md as you start, then implement approved scope only.');
  process.exit(0);
}

function tick() {
  if (opts.mode === 'request') {
    const candidates = [];
    for (const name of listRequests(requestsDir)) {
      if (!knownRequests.has(name)) candidates.push(join(requestsDir, name));
    }
    try {
      for (const name of readdirSync(opts.downloads)) {
        if (!/^request-.*\.md$/i.test(name)) continue;
        const full = join(opts.downloads, name);
        try { if (statSync(full).mtimeMs > startMs) candidates.push(full); } catch { /* ignore */ }
      }
    } catch { /* no downloads dir */ }
    candidates.sort((a, b) => { try { return statSync(b).mtimeMs - statSync(a).mtimeMs; } catch { return 0; } });
    if (candidates.length) {
      const newest = candidates[0];
      console.log(`wait-approval: REQUEST received — ${newest}`);
      console.log('----- request file -----');
      try { console.log(readFileSync(newest, 'utf8')); } catch { /* raced deletion */ }
      console.log('----- end request -----');
      console.log('wait-approval: brainstorm from this request (graph-first options + guide), then repeat the approval wait.');
      process.exit(0);
    }
    if (Date.now() > deadline) {
      console.log(`wait-approval: TIMEOUT after ${opts.timeoutMs}ms waiting for a request note. Re-run to keep waiting.`);
      process.exit(2);
    }
    if (Date.now() - lastBeat > 30000) {
      lastBeat = Date.now();
      console.log(`wait-approval: still waiting for a brainstorm/request note… (${new Date().toISOString()})`);
    }
    return;
  }
  // 1) Authoritative file placed/advanced.
  const rev = readRevision(projectFile);
  if (rev !== null && rev > baseline) finish('revision advanced', `${projectFile} is now revision ${rev} (baseline ${baseline}).`);
  // 2) Fresh download not yet placed.
  try {
    const fresh = readdirSync(opts.downloads)
      .filter((f) => /^PROJECT.*\.md$/i.test(f))
      .map((f) => join(opts.downloads, f))
      .filter((f) => { try { return statSync(f).mtimeMs > startMs; } catch { return false; } })
      .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
    for (const f of fresh) {
      const r = readRevision(f);
      if (r !== null && r > baseline) finish('download detected', `${f} is revision ${r}. Place it at .projectgraph/PROJECT.md before implementing.`);
    }
  } catch { /* downloads dir may not exist */ }
  // 3) Editor approval marker (folder-open flow): wake fully only once PROJECT.md catches up.
  for (const name of listApprovals()) {
    if (knownApprovals.has(name)) continue;
    knownApprovals.add(name);
    markerSeen = true;
    let markerRev = null;
    try {
      const txt = readFileSync(join(approvalsDir, name), 'utf8');
      markerText = txt;
      markerRev = Number(txt.match(/Approved revision:\s*(\d+)/i)?.[1] ?? '') || null;
    } catch { /* ignore */ }
    console.log(`wait-approval: approval marker ${name}${markerRev !== null ? ` (revision ${markerRev})` : ''} seen — waiting for PROJECT.md on disk to reach that revision.`);
    if (markerRev !== null && rev !== null && rev >= markerRev) finish('marker + PROJECT.md', `${approvalsDir}/${name} and ${projectFile} agree at revision ${rev}.`);
  }
  if (Date.now() > deadline) {
    console.log(`wait-approval: TIMEOUT after ${opts.timeoutMs}ms (baseline revision ${baseline}${markerSeen ? ', marker seen but PROJECT.md not yet placed' : ', no marker'}). Human may still be reviewing; re-run to keep waiting.`);
    process.exit(2);
  }
  if (Date.now() - lastBeat > 30000) {
    lastBeat = Date.now();
    console.log(`wait-approval: still waiting… (baseline revision ${baseline}, ${new Date().toISOString()})`);
  }
}

tick();
setInterval(tick, Math.max(250, opts.pollMs || 1500));
