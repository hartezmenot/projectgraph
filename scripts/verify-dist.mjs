// Static checks on the built single-file app. Cross-platform (Node only).
// This is a structural check; it does not replace the real offline browser test (AT01).
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
const file = join(dist, 'projectgraph.html');
const errors = [];
const warnings = [];

if (!existsSync(file)) {
  console.error(`verify-dist: ${file} not found. Run "npm run build".`);
  process.exit(1);
}
const extra = readdirSync(dist).filter((f) => f !== 'projectgraph.html');
if (extra.length) warnings.push(`dist/ contains additional files that are NOT part of the distributable: ${extra.join(', ')}`);

const html = readFileSync(file, 'utf8');
const bytes = Buffer.byteLength(html, 'utf8');

const checks = [
  [/<script\b[^>]*\bsrc\s*=/i, 'external <script src=…>'],
  [/<link\b[^>]*\bhref\s*=\s*["']?(?!data:)/i, '<link href=…> to a non-data resource'],
  [/@import\s+(url\()?["']?(?!data:)/i, 'CSS @import'],
  [/url\(\s*["']?https?:/i, 'CSS url() pointing at the network'],
  [/navigator\.serviceWorker\.register/, 'service worker registration'],
  [/new\s+(Shared)?Worker\s*\(/, 'web worker'],
  [/\bimport\(\s*["'`]/, 'dynamic import()'],
  [/<base\b/i, '<base> element'],
];
for (const [re, label] of checks) if (re.test(html)) errors.push(`Found ${label}.`);
if (!/http-equiv="Content-Security-Policy"[^>]*connect-src 'none'/.test(html)) errors.push('Offline Content-Security-Policy meta tag missing.');
if (!/<script type="module"[^>]*>/.test(html) && !/<script>/.test(html)) errors.push('No inline script found.');
// License compliance (ADR-024): the single file must carry the MIT license and third-party notices.
const lic = html.match(/<script type="text\/plain" id="projectgraph-licenses">([\s\S]*?)<\/script>/);
if (!lic) errors.push('Embedded license/notices block #projectgraph-licenses missing.');
else {
  if (!lic[1].includes('MIT License') || !lic[1].includes('Copyright (c) 2026 ProjectGraph contributors')) errors.push('Embedded ProjectGraph MIT license missing.');
  const notices = readFileSync('THIRD_PARTY_NOTICES.md', 'utf8').replace(/\r\n/g, '\n');
  for (const h of notices.match(/^## .+$/gm) ?? []) if (!lic[1].includes(h)) errors.push(`Embedded notices lack "${h}".`);
}

const urls = [...new Set(html.match(/https?:\/\/[^\s"'`)<>]+/g) ?? [])];
const benign = /^https?:\/\/(www\.w3\.org\/|reactjs\.org\/docs\/error-decoder|react\.dev\/errors|reactflow\.dev\/error|xyflow\.com)/;
const unknown = urls.filter((u) => !benign.test(u));
if (unknown.length) warnings.push(`String literals containing URLs (not loaded at runtime unless used): ${unknown.slice(0, 20).join(' ')}`);

const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
console.log(`verify-dist: ${file}`);
console.log(`  size: ${bytes} bytes`);
console.log(`  sha256: ${sha}`);
for (const w of warnings) console.log(`  warning: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`  ERROR: ${e}`);
  process.exit(1);
}
console.log('  structural offline checks: passed (run the AT01 browser test for real evidence)');
