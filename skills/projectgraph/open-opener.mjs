// Cross-platform opener launcher (ADR-037): agents run this so the human sees
// ProjectGraph open side-by-side immediately, instead of being told a file path
// they have to hunt for. Usage: node open-opener.mjs <projectgraph-open.html>
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const file = process.argv[2];
if (!file || process.argv.includes('--help')) {
  console.log('Usage: node open-opener.mjs <openable-copy.html>');
  process.exit(file ? 0 : 2);
}
const target = resolve(file);
if (!existsSync(target)) {
  console.error(`open-opener: file not found: ${target}`);
  process.exit(1);
}

let cmd;
let args;
if (process.platform === 'win32') {
  cmd = 'cmd.exe';
  args = ['/d', '/s', '/c', 'start', '', target];
} else if (process.platform === 'darwin') {
  cmd = 'open';
  args = [target];
} else {
  cmd = 'xdg-open';
  args = [target];
}

const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
let failed = false;
child.on('error', (e) => {
  failed = true;
  console.error(`open-opener: could not launch ${cmd} (${e.message}). Tell the human the exact path instead: ${target}`);
  process.exit(1);
});
child.unref();
// Give the spawn a breath to surface immediate failures (missing xdg-open etc.),
// then report success of the launch request. Browsers that take over the file
// (xdg-open → default browser) return control to us right away.
setTimeout(() => {
  if (!failed) console.log(`open-opener: launched ${target} via ${cmd}`);
}, 400);
