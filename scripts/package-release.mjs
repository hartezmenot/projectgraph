// Builds release/ProjectGraph-v0.1.0/ and a .zip with SHA-256 checksums.
// Pure Node (no shell utilities). Stored (uncompressed) zip entries for simplicity.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
const name = `ProjectGraph-v${version}`;
const out = join('release', name);
const html = join('dist', 'projectgraph.html');

if (!existsSync(html)) {
  console.error('package-release: dist/projectgraph.html missing; run "npm run build" first.');
  process.exit(1);
}
rmSync('release', { recursive: true, force: true });
mkdirSync(out, { recursive: true });

cpSync(html, join(out, 'projectgraph.html'));
for (const f of ['README.md', 'CHANGELOG.md', 'QUICKSTART.md', 'THIRD_PARTY_NOTICES.md', 'LICENSE']) {
  if (existsSync(f)) cpSync(f, join(out, f));
  else console.warn(`package-release: warning — ${f} not found; not included.${f === 'LICENSE' ? ' The owner must choose a license before publishing (ADR-015).' : ''}`);
}
cpSync(join('examples', 'sample-project'), join(out, 'example-project'), { recursive: true });
cpSync(join('skills', 'projectgraph'), join(out, 'skill', 'projectgraph'), { recursive: true });
cpSync(join('templates', 'CONTINUATION.template.md'), join(out, 'skill', 'projectgraph', 'CONTINUATION.template.md'));
cpSync(join('templates', 'HANDOFF.template.md'), join(out, 'skill', 'projectgraph', 'HANDOFF.template.md'));
cpSync(join('templates', 'DECISION.template.md'), join(out, 'skill', 'projectgraph', 'DECISION.template.md'));

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const files = walk(out).sort();
const sums = files.map((f) => `${sha(f)}  ${relative(out, f).split(sep).join('/')}`).join('\n') + '\n';
writeFileSync(join(out, 'SHA256SUMS.txt'), sums);

// ---- minimal zip writer (store method) ----
const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const all = walk(out).sort();
const locals = [];
const centrals = [];
let offset = 0;
for (const f of all) {
  const data = readFileSync(f);
  const nameBuf = Buffer.from(`${name}/${relative(out, f).split(sep).join('/')}`, 'utf8');
  const crc = crc32(data);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0x0800, 6); // UTF-8 names
  local.writeUInt16LE(0, 8);
  local.writeUInt32LE(0, 10); // time/date zero for reproducibility
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  local.writeUInt16LE(0, 28);
  locals.push(local, nameBuf, data);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0x0800, 8);
  central.writeUInt16LE(0, 10);
  central.writeUInt32LE(0, 12);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBuf.length, 28);
  central.writeUInt32LE(offset, 42);
  centrals.push(central, nameBuf);
  offset += 30 + nameBuf.length + data.length;
}
const centralBuf = Buffer.concat(centrals);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(all.length, 8);
end.writeUInt16LE(all.length, 10);
end.writeUInt32LE(centralBuf.length, 12);
end.writeUInt32LE(offset, 16);
const zipPath = join('release', `${name}.zip`);
writeFileSync(zipPath, Buffer.concat([...locals, centralBuf, end]));
writeFileSync(`${zipPath}.sha256`, `${sha(zipPath)}  ${name}.zip\n`);
console.log(`package-release: ${zipPath} (${all.length} files)`);
console.log(`package-release: ${readFileSync(`${zipPath}.sha256`, 'utf8').trim()}`);
