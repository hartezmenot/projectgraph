// Non-destructive migration of the application from this folder into the intended repository root.
//
//   node scripts/migrate-to-root.mjs            -> dry run (default): prints the plan, changes nothing
//   node scripts/migrate-to-root.mjs --apply    -> copies files, then verifies every copy by SHA-256
//
// Rules: COPY only (the source folder is left intact; delete it manually after review).
// Never overwrites: any existing destination path aborts the whole run before anything is copied.
// Build outputs and installed dependencies are not migrated (reinstall with `npm ci` at the root).
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEST = resolve(process.env.PG_MIGRATE_DEST ?? join(SRC, '..'));
const APPLY = process.argv.includes('--apply');
const EXCLUDE_DIRS = new Set(['node_modules', 'dist', 'release', 'coverage', 'playwright-report', 'test-results', '.git']);

const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (!EXCLUDE_DIRS.has(name)) walk(p, out);
    } else out.push(p);
  }
  return out;
}

const destRel = relative(SRC, DEST);
if (destRel === '' || (!destRel.startsWith('..') && !isAbsolute(destRel))) {
  console.error(`Refusing: destination ${DEST} is the source folder or inside it.`);
  process.exit(1);
}
const files = walk(SRC).map((abs) => ({ abs, rel: relative(SRC, abs) }));
const collisions = files.filter((f) => existsSync(join(DEST, f.rel)));
const topLevel = [...new Set(files.map((f) => f.rel.split(/[\\/]/)[0]))].sort();
const untouched = existsSync(DEST) ? readdirSync(DEST).filter((n) => !topLevel.includes(n)) : [];

console.log(`source:      ${SRC}`);
console.log(`destination: ${DEST}`);
console.log(`mode:        ${APPLY ? 'APPLY (copy + verify)' : 'DRY RUN (no changes)'}`);
console.log(`files:       ${files.length} (excluded dirs: ${[...EXCLUDE_DIRS].join(', ')})`);
console.log(`top-level entries to create: ${topLevel.join(', ')}`);
console.log(`existing destination entries left untouched: ${untouched.join(', ') || '(none)'}`);
if (collisions.length) {
  console.error(`ABORT: ${collisions.length} destination path(s) already exist; nothing was copied:`);
  for (const c of collisions.slice(0, 50)) console.error(`  ${c.rel}`);
  process.exit(1);
}
console.log('collisions:  none');
if (!APPLY) {
  console.log('Dry run complete. Re-run with --apply to copy.');
  process.exit(0);
}
for (const f of files) {
  mkdirSync(dirname(join(DEST, f.rel)), { recursive: true });
  copyFileSync(f.abs, join(DEST, f.rel));
}
const bad = files.filter((f) => sha(f.abs) !== sha(join(DEST, f.rel)));
if (bad.length) {
  console.error(`VERIFY FAILED for ${bad.length} file(s): ${bad.map((b) => b.rel).join(', ')}`);
  process.exit(1);
}
console.log(`Copied and verified ${files.length} files. The source folder was not modified.`);
console.log('Next: cd to the destination, run `npm ci`, `npm run check`, then the e2e suite; remove the old folder only after review.');
