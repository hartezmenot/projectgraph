// Generates an "openable copy" of the ProjectGraph editor with a project embedded,
// so the human double-clicks ONE visible file in the project root and the project is
// already open for checking — no import step, no hunting inside .projectgraph/.
// ADR-027. The copy is a derivative snapshot only: .projectgraph/PROJECT.md on disk
// remains the sole authority. Regenerate after every PROJECT.md change; deleting the
// copy is always safe. Development/agent tooling only — opening the copy needs no Node.
//
// Usage (from the project root):
//   node make-openable.mjs [--editor <stock projectgraph.html>]
//                          [--project <.projectgraph/PROJECT.md>]
//                          [--out <projectgraph-open.html>]
// Defaults find dist/projectgraph.html or ./projectgraph.html in the current folder.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const START = '<!-- projectgraph:data:start -->';
const END = '<!-- projectgraph:data:end -->';
const BLOCK_ID = 'projectgraph-embedded-project';
const META_ID = 'projectgraph-embedded-meta';
const ACTIVITY_ID = 'projectgraph-embedded-activity';
const MAX_BYTES = 2_097_152;

function fail(message) {
  console.error(`make-openable: ${message}`);
  process.exit(1);
}

const args = process.argv.slice(2);
const opts = {};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--help' || a === '-h') {
    console.log('Usage: node make-openable.mjs [--editor <file>] [--project <PROJECT.md>] [--out <file>]');
    process.exit(0);
  }
  if (a === '--editor' || a === '--project' || a === '--out' || a === '--activity') {
    const v = args[++i];
    if (!v) fail(`${a} needs a value.`);
    opts[a.slice(2)] = v;
  } else {
    fail(`Unknown argument "${a}". Use --help.`);
  }
}

const cwd = process.cwd();
// Repo layout puts the built editor at <repo>/dist/projectgraph.html;
// the skill copy of this script sits in skill/projectgraph/, one level above a release folder.
const scriptDir = dirname(fileURLToPath(import.meta.url));

function firstExisting(candidates, what) {
  for (const c of candidates) if (existsSync(c)) return resolve(c);
  fail(`Could not find ${what}. Tried:\n  ${candidates.join('\n  ')}\nPass it explicitly (see --help).`);
}

const editorPath = opts.editor
  ? resolve(opts.editor)
  : firstExisting(
      [
        join(cwd, 'dist', 'projectgraph.html'),
        join(cwd, 'projectgraph.html'),
        join(scriptDir, '..', 'dist', 'projectgraph.html'),
        join(scriptDir, '..', 'projectgraph.html'),
        join(scriptDir, '..', '..', 'projectgraph.html'),
      ],
      'the stock editor (projectgraph.html)',
    );
if (!existsSync(editorPath)) fail(`Editor not found: ${editorPath}`);

const projectPath = resolve(opts.project ?? join(cwd, '.projectgraph', 'PROJECT.md'));
if (!existsSync(projectPath)) fail(`Project file not found: ${projectPath} (expected .projectgraph/PROJECT.md)`);
const outPath = resolve(opts.out ?? join(cwd, 'projectgraph-open.html'));
if (outPath === editorPath) fail('--out must not overwrite the stock editor. Point --out at a new file name such as projectgraph-open.html.');

const projectBytes = readFileSync(projectPath);
if (projectBytes.length > MAX_BYTES) fail(`${basename(projectPath)} is ${projectBytes.length} bytes; the limit is ${MAX_BYTES}.`);
const projectText = projectBytes.toString('utf8');
const count = (needle) => projectText.split(needle).length - 1;
if (count(START) !== 1 || count(END) !== 1) {
  fail(`${basename(projectPath)} does not contain exactly one ProjectGraph data envelope. Refusing to embed an invalid project file.`);
}

const html = readFileSync(editorPath, 'utf8');
const openTag = `<script type="text/plain" id="${BLOCK_ID}">`;
const openAt = html.indexOf(openTag);
if (openAt === -1 || html.indexOf(openTag, openAt + 1) !== -1) {
  fail(`Editor ${editorPath} does not contain exactly one #${BLOCK_ID} block. Use a stock build (0.1.0-rc.1 or newer).`);
}
const innerStart = openAt + openTag.length;
const innerEnd = html.indexOf('</script>', innerStart);
if (innerEnd === -1) fail(`Editor ${editorPath} has an unclosed #${BLOCK_ID} block.`);
const current = html.slice(innerStart, innerEnd).trim();
if (current !== 'null') {
  fail('This editor file already has a project embedded. Generate the openable copy from a stock editor file instead (a project must never be embedded twice).');
}

// JSON string literal with "<" escaped: the payload cannot terminate the script block,
// whatever the project narrative contains. The editor JSON-decodes it back exactly.
const payload = JSON.stringify(projectText).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

// Provenance stamp (ADR-027 check follow-up): when this snapshot was taken from which
// revision/sourceRef, shown in the editor banner so a stale copy never looks fresh.
// Older stock editors without a meta block still work; they just show no stamp.
let metaPayload = null;
const metaOpenTag = `<script type="text/plain" id="${META_ID}">`;
const metaOpenAt = html.indexOf(metaOpenTag);
if (metaOpenAt !== -1) {
  if (html.indexOf(metaOpenTag, metaOpenAt + 1) !== -1) fail(`Editor ${editorPath} contains the #${META_ID} block more than once.`);
  const metaInnerStart = metaOpenAt + metaOpenTag.length;
  const metaInnerEnd = html.indexOf('</script>', metaInnerStart);
  if (metaInnerEnd === -1) fail(`Editor ${editorPath} has an unclosed metadata block.`);
  if (html.slice(metaInnerStart, metaInnerEnd).trim() !== 'null') fail('This editor file already has embedded-project metadata. Generate the openable copy from a stock editor file instead.');
  let parsed = null;
  try {
    parsed = JSON.parse(projectText.match(/```json\r?\n([\s\S]*?)\r?\n```/)?.[1] ?? '');
  } catch {
    parsed = null; // editor will report the real problem on open; stamp what we can
  }
  const meta = {
    generatedAt: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
    ...(parsed?.id ? { projectId: parsed.id } : {}),
    ...(parsed?.revision !== undefined ? { revision: parsed.revision } : {}),
    ...(parsed?.sourceRef ? { sourceRef: parsed.sourceRef } : {}),
  };
  metaPayload = { innerStart: metaInnerStart, innerEnd: metaInnerEnd, text: JSON.stringify(meta).replace(/</g, '\\u003c') };
}

let out;
if (metaPayload && metaPayload.innerStart > innerEnd) {
  out =
    html.slice(0, innerStart) +
    payload +
    html.slice(innerEnd, metaPayload.innerStart) +
    metaPayload.text +
    html.slice(metaPayload.innerEnd);
} else {
  out = html.slice(0, innerStart) + payload + html.slice(innerEnd);
  if (metaPayload) out = out.slice(0, metaPayload.innerStart) + metaPayload.text + out.slice(metaPayload.innerEnd);
}

// Activity snapshot (ADR-034): embed proposals/agent-activity.md when present so an
// opener shows where the agent is right now. --activity overrides the discovery path.
function replaceBlockContent(currentHtml, id, makeText) {
  const tag = `<script type="text/plain" id="${id}">`;
  const at = currentHtml.indexOf(tag);
  if (at === -1) return currentHtml;
  const start = at + tag.length;
  const end = currentHtml.indexOf('</script>', start);
  if (end === -1) fail(`Editor ${editorPath} has an unclosed #${id} block.`);
  return currentHtml.slice(0, start) + makeText(currentHtml.slice(start, end)) + currentHtml.slice(end);
}
let activityText = null;
const activityPath = opts.activity
  ? resolve(opts.activity)
  : join(dirname(projectPath), 'proposals', 'agent-activity.md');
if (opts.activity && !existsSync(activityPath)) fail(`Activity file not found: ${activityPath}`);
if (existsSync(activityPath)) activityText = readFileSync(activityPath, 'utf8');
if (activityText) {
  const encoded = JSON.stringify(activityText).replace(/</g, '\\u003c');
  out = replaceBlockContent(out, ACTIVITY_ID, (inner) => {
    if (inner.trim() !== 'null') fail('This editor file already has an activity snapshot embedded. Generate from a stock editor instead.');
    return encoded;
  });
}
writeFileSync(outPath, out, 'utf8');

const rev = projectText.match(/"revision"\s*:\s*(\d+)/)?.[1];
console.log(`make-openable: wrote ${outPath}`);
console.log(`  embedded: ${projectPath}${rev !== undefined ? ` (revision ${rev})` : ''}`);
if (activityText) console.log(`  embedded activity snapshot: ${activityPath} (static — live updates need the folder opened in Chromium/Edge)`);
console.log('  Next: double-click the output file to open the project for checking.');
console.log('  After changes: Download PROJECT.md in the editor, replace .projectgraph/PROJECT.md, then re-run this script to refresh the copy.');
