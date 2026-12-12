// One-command editor setup for humans AND coding agents (ADR-027 follow-up).
//
//   node scripts/setup.mjs [--e2e] [--in-place]
//
// What it does, from any working directory:
//   1. Checks Node >= 20.
//   2. Probes whether this filesystem can create symlinks. npm needs them for
//      node_modules/.bin; NTFS mounts (e.g. /mnt/win on Linux, some WSL setups)
//      cannot, and a node_modules created on another OS has junction files that
//      break the same way. When symlinks are impossible, the source is copied to
//      a temp build directory on a native filesystem, built there, and only the
//      resulting single-file dist/projectgraph.html is copied back.
//   3. Runs `npm ci` (exact lockfile) and `npm run build` there.
//   4. With --e2e, also downloads the Playwright Chromium browser (dev only;
//      end users opening the HTML never need it) so `npm run test:e2e` can run.
//
// End users of the editor need none of this: they open the built HTML file.
// This script exists so an agent can prepare/refresh projectgraph.html itself
// instead of asking the human to run npm commands in the right directory.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const wantE2e = args.includes('--e2e');
const inPlace = args.includes('--in-place');
for (const a of args) {
  if (a !== '--e2e' && a !== '--in-place' && a !== '--help' && a !== '-h') {
    console.error(`setup: unknown argument "${a}" (try --help)`);
    process.exit(1);
  }
  if (a === '--help' || a === '-h') {
    console.log('Usage: node scripts/setup.mjs [--e2e] [--in-place]');
    console.log('  --e2e       also install Playwright Chromium for npm run test:e2e');
    console.log('  --in-place  build in this checkout even if symlinks are unavailable (will fail on NTFS mounts)');
    process.exit(0);
  }
}

const major = Number(process.versions.node.split('.')[0]);
if (!(major >= 20)) {
  console.error(`setup: Node >= 20 is required (found ${process.version}). Install Node 20, 22 or >=24 first.`);
  process.exit(1);
}

function canSymlink(dir) {
  const probe = join(dir, '.pg-setup-probe');
  try {
    try {
      unlinkSync(probe);
    } catch {
      /* not present */
    }
    symlinkSync('package.json', probe);
    unlinkSync(probe);
    return true;
  } catch {
    try {
      unlinkSync(probe);
    } catch {
      /* ignore */
    }
    return false;
  }
}

const useTempCopy = !inPlace && !canSymlink(repoRoot);
const buildDir = useTempCopy ? join(tmpdir(), 'projectgraph-build') : repoRoot;

const EXCLUDE_TOP = new Set([
  'node_modules',
  '.git',
  'dist',
  'release',
  'test-results',
  'playwright-report',
  'projectgraph-v0.1-spec-pack',
  '.agents',
  '.freebuff',
  '.lain',
  'Claude outputs',
]);

if (useTempCopy) {
  console.log(`setup: this filesystem cannot create symlinks (npm needs them) — building in a temp copy at ${buildDir}`);
  rmSync(buildDir, { recursive: true, force: true });
  mkdirSync(buildDir, { recursive: true });
  cpSync(repoRoot, buildDir, {
    recursive: true,
    filter: (src) => {
      const rel = relative(repoRoot, src);
      if (!rel) return true;
      const top = rel.split(sep)[0];
      return !EXCLUDE_TOP.has(top) && basename(rel) !== 'ProjectGraph_DeepSeek_V4_1_Flash_Handoff.zip';
    },
  });
  function basename(p) {
    return p.split(sep).pop() ?? p;
  }
} else {
  console.log(`setup: building in place at ${buildDir}`);
}

function run(cmd, runArgs, cwd) {
  const isWin = process.platform === 'win32';
  const full = isWin ? `${cmd}.cmd` : cmd;
  console.log(`setup: $ ${full} ${runArgs.join(' ')}  (in ${cwd})`);
  const r = spawnSync(full, runArgs, { cwd, stdio: 'inherit', shell: isWin });
  if (r.error) {
    console.error(`setup: could not run ${full}: ${r.error.message}`);
    process.exit(1);
  }
  if (r.status !== 0) {
    console.error(`setup: ${full} ${runArgs.join(' ')} failed with exit code ${r.status}.`);
    process.exit(r.status ?? 1);
  }
}

// A node_modules from another OS (Windows junctions) breaks bin links everywhere;
// npm ci removes it anyway, but say so when we can see it.
const binDir = join(buildDir, 'node_modules', '.bin');
if (!useTempCopy && existsSync(binDir) && process.platform !== 'win32') {
  console.log('setup: removing any pre-existing node_modules (npm ci reinstalls exactly from the lockfile)');
  rmSync(join(buildDir, 'node_modules'), { recursive: true, force: true });
}

run('npm', ['ci'], buildDir);
run('npm', ['run', 'build'], buildDir);

const built = join(buildDir, 'dist', 'projectgraph.html');
if (!existsSync(built)) {
  console.error(`setup: build did not produce ${built}`);
  process.exit(1);
}
const sha = createHash('sha256').update(readFileSync(built)).digest('hex');
console.log(`setup: built ${built}`);
console.log(`setup: sha256 ${sha}`);

if (useTempCopy) {
  mkdirSync(join(repoRoot, 'dist'), { recursive: true });
  writeFileSync(join(repoRoot, 'dist', 'projectgraph.html'), readFileSync(built));
  console.log(`setup: copied the single-file build back to ${join(repoRoot, 'dist', 'projectgraph.html')}`);
  console.log('setup: open that file in any desktop browser — no server, account, or network needed.');
}

if (wantE2e) {
  run('npx', ['playwright', 'install', 'chromium'], buildDir);
  console.log(`setup: Chromium installed. Run the browser tests with:  cd ${buildDir} && npm run test:e2e`);
  if (useTempCopy) console.log('setup: note the test run happens in the temp build copy (same source, native filesystem).');
}
console.log('setup: done.');
