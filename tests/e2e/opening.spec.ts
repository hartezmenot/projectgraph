// AT24 — openable copies, folder/drop opening, light apply flow (ADR-027).
// Runs against the built dist file through file://. The generator is exercised
// for real (node scripts/make-openable.mjs), then the generated copy is opened.
import { expect, test, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const DIST = resolve(process.env.PG_APP_PATH ?? join('dist', 'projectgraph.html'));
const APP_URL = pathToFileURL(DIST).href;
const SAMPLE_MD = resolve('examples', 'sample-project', '.projectgraph', 'PROJECT.md');
test.beforeAll(() => {
  if (!existsSync(DIST)) throw new Error(`${DIST} is missing: run "npm run build" first.`);
});
test.use({ viewport: { width: 1280, height: 800 } });

function watch(page: Page) {
  const bad: string[] = [];
  page.on('request', (r) => {
    if (!/^(file|data|blob):/.test(r.url())) bad.push(r.url());
  });
  page.on('console', (m) => {
    if (m.type() === 'error') bad.push(m.text());
  });
  page.on('pageerror', (e) => bad.push(String(e)));
  page.on('dialog', (d) => {
    bad.push(`dialog: ${d.message()}`);
    void d.dismiss();
  });
  return () => expect(bad).toEqual([]);
}

test('AT24a: openable copy opens with the project already loaded and explains itself', async ({ page }) => {
  const clean = watch(page);
  const dir = mkdtempSync(join(tmpdir(), 'pg-openable-'));
  const opener = join(dir, 'projectgraph-open.html');
  execFileSync(process.execPath, [resolve('scripts', 'make-openable.mjs'), '--editor', DIST, '--project', SAMPLE_MD, '--out', opener], { stdio: 'pipe' });
  // The generated copy is a normal file:// page: no network, project visible immediately.
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(opener).href);
  await expect(page.getByText('Sample workspace — planning only')).toBeVisible();
  await expect(page.getByTestId('embedded-banner')).toContainText('PROJECT.md on disk has not changed');
  await expect(page.getByTestId('embedded-meta')).toContainText(/Snapshot generated \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z from sourceRef/);
  await expect(page.getByRole('button', { name: 'Create project' })).toHaveCount(0);
  // "Why not verified yet" is a plain sentence on the inspector, not a buried code.
  await page.getByRole('button', { name: 'Show list' }).click();
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page.getByTestId('why-not-verified')).toContainText('Why not verified yet:');
  clean();
});

test('AT24b: picking the project folder finds .projectgraph/PROJECT.md itself (Chromium/Edge)', async ({ page }, testInfo) => {
  test.skip(!['chromium', 'msedge'].includes(testInfo.project.name), 'directory picking is a Chromium/Edge enhancement; drop/import remain the universal paths');
  const clean = watch(page);
  const root = mkdtempSync(join(tmpdir(), 'pg-folder-'));
  const pgDir = join(root, 'myapp', '.projectgraph');
  mkdirSync(pgDir, { recursive: true });
  copyFileSync(SAMPLE_MD, join(pgDir, 'PROJECT.md'));
  await page.goto(APP_URL);
  await page.getByTestId('folder-input').setInputFiles(join(root, 'myapp'));
  await expect(page.getByText('Sample workspace — planning only')).toBeVisible();
  clean();
});

test('AT24c: dropping a PROJECT.md file onto the page loads it', async ({ page }) => {
  const clean = watch(page);
  const sampleText = readFileSync(SAMPLE_MD, 'utf8');
  await page.goto(APP_URL);
  await expect(page.getByTestId('drop-hint')).toBeVisible();
  await page.evaluate((text) => {
    const dt = new DataTransfer();
    dt.items.add(new File([text], 'PROJECT.md', { type: 'text/markdown' }));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, sampleText);
  await expect(page.getByText('Sample workspace — planning only')).toBeVisible();
  clean();
});

test('AT24d: Apply & download in one click, and the name is remembered next time', async ({ page }) => {
  const clean = watch(page);
  await page.goto(APP_URL);
  await page.getByRole('button', { name: 'Load sample' }).click();
  await page.getByRole('button', { name: 'Show list' }).click();
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  const insp = page.getByRole('complementary', { name: 'Node inspector' });
  await insp.getByLabel('Title').fill('Login updated');
  await insp.getByRole('button', { name: 'Save to draft' }).click();
  await page.getByRole('button', { name: 'Review changes' }).click();
  const review = page.getByRole('dialog', { name: 'Review changes' });
  await review.getByLabel('Your name (person applying)').fill('AT24 Tester');
  await review.getByLabel('Reason for this change').fill('Light apply flow check');
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    review.getByRole('button', { name: 'Apply & download PROJECT.md' }).click(),
  ]);
  await expect(review).toBeHidden();
  await expect(page.getByTestId('doc-state')).toHaveText('Download requested');
  const out = join(mkdtempSync(join(tmpdir(), 'pg-at24-')), 'PROJECT.md');
  await dl.saveAs(out);
  const md = readFileSync(out, 'utf8');
  const data = JSON.parse(md.match(/```json\r?\n([\s\S]*?)\r?\n```/)![1]);
  expect(data.revision).toBe(1);
  expect(data.nodes.find((n: { id: string }) => n.id === 'login').title).toBe('Login updated');
  expect(data.history[0].actor).toBe('AT24 Tester');

  // Second edit: the name field is prefilled (still editable), reason is not invented.
  await page.getByRole('button', { name: 'Login updated', exact: true }).click();
  await insp.getByLabel('Title').fill('Login updated again');
  await insp.getByRole('button', { name: 'Save to draft' }).click();
  await page.getByRole('button', { name: 'Review changes' }).click();
  await expect(page.getByRole('dialog', { name: 'Review changes' }).getByLabel('Your name (person applying)')).toHaveValue('AT24 Tester');
  clean();
});

test('AT25a: approve-all-proposed goes through draft + Review & Apply (ADR-028)', async ({ page }) => {
  const clean = watch(page);
  await page.goto(APP_URL);
  await page.getByRole('button', { name: 'Load sample' }).click();
  // Sample has exactly one proposed leaf: Change directory.
  await page.getByRole('button', { name: /Approve all proposed/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Approve all proposed nodes?' });
  await expect(dialog).toContainText('Change directory');
  await dialog.getByRole('button', { name: 'Approve 1 into draft' }).click();
  // ADR-030: Review & Apply (name + reason) opens by itself after approval.
  const review = page.getByRole('dialog', { name: 'Review changes' });
  await expect(review).toBeVisible();
  await review.getByLabel('Your name (person applying)').fill('AT25 Tester');
  await review.getByLabel('Reason for this change').fill('Bulk-approve check');
  await review.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.getByText('rev 1')).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PROJECT.md' }).click()]);
  const out = join(mkdtempSync(join(tmpdir(), 'pg-at25-')), 'PROJECT.md');
  await dl.saveAs(out);
  const data = JSON.parse(readFileSync(out, 'utf8').match(/```json\r?\n([\s\S]*?)\r?\n```/)![1]);
  expect(data.nodes.find((n: { id: string }) => n.id === 'change-directory').scope).toBe('approved');
  clean();
});

test('AT25b: Copy node for chat puts a self-contained brief on the clipboard', async ({ page }) => {
  const clean = watch(page);
  await page.goto(APP_URL);
  await page.evaluate(() => {
    const w = window as unknown as { __copied: string };
    w.__copied = '';
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (t: string) => {
          w.__copied = t;
        },
      },
    });
  });
  await page.getByRole('button', { name: 'Load sample' }).click();
  await page.getByRole('button', { name: 'Show list' }).click();
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  const insp = page.getByRole('complementary', { name: 'Node inspector' });
  await insp.getByRole('button', { name: 'Copy node for chat' }).click();
  await expect(insp.getByText('Copied — paste into your agent chat')).toBeVisible();
  const copied = await page.evaluate(() => (window as unknown as { __copied: string }).__copied);
  expect(copied).toContain('"Login" (login)');
  expect(copied).toContain('Contained in: Settings (settings)');
  expect(copied).toContain('Instruction for the agent:');
  clean();
});

test('AT25c: multiple proposal files queue as Proposal 1..N; Later keeps waiting, Reject advances (ADR-029)', async ({ page }) => {
  const clean = watch(page);
  const dir = mkdtempSync(join(tmpdir(), 'pg-queue-'));
  const sample = readFileSync(SAMPLE_MD, 'utf8');
  const a = join(dir, 'PROJECT.proposed-a.md');
  const b = join(dir, 'PROJECT.proposed-b.md');
  writeFileSync(a, sample.replace('"title": "Login"', '"title": "Login A"'));
  writeFileSync(b, sample.replace('"title": "Login"', '"title": "Login B"'));
  await page.goto(APP_URL);
  await page.getByTestId('import-input').setInputFiles([a, b]);
  const dialog = page.getByRole('dialog', { name: /Review proposal/ });
  await expect(dialog).toContainText('Proposal 1 of 2 — PROJECT.proposed-a.md');
  // Later: dialog closes, both proposals stay in the waiting tray.
  await dialog.getByRole('button', { name: 'Later — keep waiting' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('pending-banner')).toContainText('2 proposal(s) waiting for your review');
  // Reopen from the tray, then Reject advances to proposal 2.
  await page.getByRole('button', { name: 'Review next proposal' }).click();
  await expect(dialog).toContainText('Proposal 1 of 2 — PROJECT.proposed-a.md');
  await dialog.getByRole('button', { name: 'Reject proposal' }).click();
  await expect(dialog).toContainText('Proposal 2 of 2 — PROJECT.proposed-b.md');
  await dialog.getByRole('button', { name: 'Reject proposal' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('pending-banner')).toHaveCount(0);
  await expect(page.getByText(/Rejected PROJECT\.proposed-b\.md in this session/)).toBeVisible();
  clean();
});

test('AT25d: folder with PROJECT.md + proposals loads the project and trays the proposals (ADR-029)', async ({ page }, testInfo) => {
  test.skip(!['chromium', 'msedge'].includes(testInfo.project.name), 'folder picking is a Chromium/Edge enhancement; drag-and-drop covers other engines');
  const clean = watch(page);
  const root = mkdtempSync(join(tmpdir(), 'pg-tray-'));
  const pgDir = join(root, 'myapp', '.projectgraph');
  mkdirSync(join(pgDir, 'proposals'), { recursive: true });
  copyFileSync(SAMPLE_MD, join(pgDir, 'PROJECT.md'));
  const sample = readFileSync(SAMPLE_MD, 'utf8');
  writeFileSync(join(pgDir, 'proposals', 'PROJECT.proposed-a.md'), sample.replace('"title": "Login"', '"title": "Login Tray"'));
  await page.goto(APP_URL);
  await page.getByTestId('folder-input').setInputFiles(join(root, 'myapp'));
  await expect(page.getByText('Sample workspace — planning only')).toBeVisible();
  await expect(page.getByTestId('pending-banner')).toContainText('1 proposal(s) waiting for your review');
  await page.getByRole('button', { name: 'Review next proposal' }).click();
  const dialog = page.getByRole('dialog', { name: /Review proposal/ });
  await expect(dialog).toContainText('Login Tray');
  await dialog.getByRole('button', { name: 'Later — keep waiting' }).click();
  await expect(page.getByTestId('pending-banner')).toBeVisible();
  clean();
});

test('AT26b: a saved viewport showing no nodes auto-fits on load instead of a blank canvas (ADR-031)', async ({ page }) => {
  const clean = watch(page);
  const dir = mkdtempSync(join(tmpdir(), 'pg-autofit-'));
  const md = readFileSync(SAMPLE_MD, 'utf8');
  const m = md.match(/```json\r?\n([\s\S]*?)\r?\n```/)!;
  const data = JSON.parse(m[1]);
  data.viewport = { x: -100000, y: -100000, zoom: 1 };
  const file = join(dir, 'PROJECT.md');
  writeFileSync(file, md.replace(m[1], JSON.stringify(data, null, 2)));
  await page.goto(APP_URL);
  await page.getByTestId('import-input').setInputFiles(file);
  await expect(page.getByText('Sample workspace — planning only')).toBeVisible();
  await expect
    .poll(async () => {
      const graphBox = await page.getByTestId('graph').boundingBox();
      const nodeBox = await page.getByTestId('node-login').boundingBox();
      if (!graphBox || !nodeBox) return false;
      return (
        nodeBox.x < graphBox.x + graphBox.width &&
        nodeBox.x + nodeBox.width > graphBox.x &&
        nodeBox.y < graphBox.y + graphBox.height &&
        nodeBox.y + nodeBox.height > graphBox.y
      );
    })
    .toBe(true);
  clean();
});

test('AT28a: Ask the agent downloads a graph-first request file for the clicked node (ADR-033)', async ({ page }) => {
  const clean = watch(page);
  await page.goto(APP_URL);
  await page.getByRole('button', { name: 'Load sample' }).click();
  await page.getByRole('button', { name: 'Show list' }).click();
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  const insp = page.getByRole('complementary', { name: 'Node inspector' });
  await insp.getByLabel('Your instruction for the agent').fill("Wire this to Backup; don't recreate a dashboard.");
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    insp.getByRole('button', { name: 'Send to agent' }).click(),
  ]);
  const out = join(mkdtempSync(join(tmpdir(), 'pg-at28-')), 'request.md');
  await dl.saveAs(out);
  const text = readFileSync(out, 'utf8');
  expect(text).toContain('"Login" (login)');
  expect(text).toContain("Wire this to Backup; don't recreate a dashboard.");
  expect(text).toContain('Change the GRAPH FIRST');
  expect(text).toContain('agent-requests/done/');
  clean();
});

test('AT28b: per-group approve approves only that group’s proposed nodes, then opens Review (ADR-033)', async ({ page }) => {
  const clean = watch(page);
  const dir = mkdtempSync(join(tmpdir(), 'pg-at28b-'));
  const md = readFileSync(SAMPLE_MD, 'utf8');
  const m = md.match(/```json\r?\n([\s\S]*?)\r?\n```/)!;
  const data = JSON.parse(m[1]);
  data.nodes.find((n: { id: string }) => n.id === 'logout').scope = 'proposed';
  // Ungroup Change directory so it is outside Settings and must stay proposed.
  data.edges = data.edges.filter((e: { type: string; target: string }) => !(e.type === 'contains' && e.target === 'change-directory'));
  const file = join(dir, 'PROJECT.md');
  writeFileSync(file, md.replace(m[1], JSON.stringify(data, null, 2)));
  await page.goto(APP_URL);
  await page.getByTestId('import-input').setInputFiles(file);
  await expect(page.getByText('Sample workspace — planning only')).toBeVisible();
  await page.getByRole('button', { name: 'Show list' }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const insp = page.getByRole('complementary', { name: 'Node inspector' });
  await insp.getByRole('button', { name: /Approve this group's proposed nodes/ }).click();
  const review = page.getByRole('dialog', { name: 'Review changes' });
  await expect(review).toBeVisible();
  await review.getByLabel('Your name (person applying)').fill('AT28 Tester');
  await review.getByLabel('Reason for this change').fill('Per-group approve check');
  await review.getByRole('button', { name: 'Apply', exact: true }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PROJECT.md' }).click()]);
  const out = join(mkdtempSync(join(tmpdir(), 'pg-at28b-out-')), 'PROJECT.md');
  await dl.saveAs(out);
  const applied = JSON.parse(readFileSync(out, 'utf8').match(/```json\r?\n([\s\S]*?)\r?\n```/)![1]);
  expect(applied.nodes.find((n: { id: string }) => n.id === 'logout').scope).toBe('approved');
  expect(applied.nodes.find((n: { id: string }) => n.id === 'change-directory').scope).toBe('proposed');
  clean();
});

test('AT29a: opener embeds the agent-activity snapshot and shows the live panel (ADR-034)', async ({ page }) => {
  const clean = watch(page);
  const dir = mkdtempSync(join(tmpdir(), 'pg-activity-'));
  const pgDir = join(dir, '.projectgraph');
  mkdirSync(join(pgDir, 'proposals'), { recursive: true });
  copyFileSync(SAMPLE_MD, join(pgDir, 'PROJECT.md'));
  writeFileSync(
    join(pgDir, 'proposals', 'agent-activity.md'),
    ['Updated: 2026-12-11T15:30:00Z', 'Status: implementing', 'Node: login', 'Step: Wiring token refresh', 'Touched: src/auth/login.ts', 'Drift: none', 'Next: Add failure-path test'].join('\n'),
  );
  const opener = join(dir, 'projectgraph-open.html');
  execFileSync(process.execPath, [resolve('scripts', 'make-openable.mjs'), '--editor', DIST, '--project', join(pgDir, 'PROJECT.md'), '--out', opener], { stdio: 'pipe' });
  await page.goto(pathToFileURL(opener).href);
  const panel = page.getByTestId('agent-activity');
  await expect(panel).toContainText('Agent activity snapshot');
  await expect(panel).toContainText('implementing');
  await expect(panel).toContainText('Wiring token refresh');
  await expect(panel).toContainText('src/auth/login.ts');
  clean();
});

test('AT29b: checker flags activity touched files outside approved sourcePaths as drift', async ({ page }) => {
  const dir = mkdtempSync(join(tmpdir(), 'pg-check-drift-'));
  const pgDir = join(dir, '.projectgraph');
  mkdirSync(join(pgDir, 'proposals'), { recursive: true });
  copyFileSync(SAMPLE_MD, join(pgDir, 'PROJECT.md'));
  writeFileSync(
    join(pgDir, 'proposals', 'agent-activity.md'),
    ['Updated: 2026-12-11T15:30:00Z', 'Status: implementing', 'Node: login', 'Step: Sneaky extra feature', 'Touched: src/auth/login.ts, src/secret/new-thing.ts', 'Drift: none'].join('\n'),
  );
  const out = execFileSync(process.execPath, [resolve('scripts', 'check-project.mjs'), '--project', dir, '--json'], { encoding: 'utf8' });
  const report = JSON.parse(out);
  expect(report.ok).toBe(true);
  expect(report.warnings.join('\n')).toContain('outside every approved node');
  expect(report.warnings.join('\n')).toContain('src/secret/new-thing.ts');
  expect(report.info.activity.nodeId).toBe('login');
  void page;
});

test('AT30: screen preview tabs pick their node and jump to Ask-the-agent (ADR-035)', async ({ page }) => {
  const clean = watch(page);
  await page.goto(APP_URL);
  await page.getByRole('button', { name: 'Load sample' }).click();
  await page.getByRole('button', { name: /^Screens/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Screen previews' });
  await expect(dialog).toBeVisible();
  await dialog.locator('[data-element-id="tab-logout"]').click();
  await expect(dialog.getByTestId('picked-element')).toContainText('Logout (logout)');
  await dialog.getByRole('button', { name: 'Ask agent about this' }).click();
  await expect(dialog).toHaveCount(0);
  const insp = page.getByRole('complementary', { name: 'Node inspector' });
  await expect(insp.getByRole('heading', { name: 'Logout' })).toBeVisible();
  await expect(page.locator('#agent-instruction')).toBeFocused();
  clean();
});

test('AT30b: options tabs — tick Option A + note, one-click approve, other option stays proposed (ADR-036)', async ({ page }) => {
  const clean = watch(page);
  await page.goto(APP_URL);
  await page.getByTestId('import-input').setInputFiles(resolve('.projectgraph', 'proposals', 'PROJECT.proposed.md'));
  // Real path: proposal review first (Later keeps it waiting), accept into a draft,
  // cancel the auto-opened Review (keep draft), then the options banner appears.
  const proposalDlg = page.getByRole('dialog', { name: /Review proposal/ });
  await expect(proposalDlg).toBeVisible();
  await proposalDlg.getByRole('button', { name: 'Select non-conflicting' }).click();
  await proposalDlg.getByRole('button', { name: 'Add selected to draft' }).click();
  const autoReview = page.getByRole('dialog', { name: 'Review changes' });
  await expect(autoReview).toBeVisible();
  await autoReview.getByRole('button', { name: 'Cancel (keep draft)' }).click();
  await expect(page.getByTestId('options-banner')).toBeVisible();
  await page.getByRole('button', { name: 'Review options' }).click();
  const dialog = page.getByRole('dialog', { name: 'Choose an option' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel(/I like this option/).check();
  await dialog.getByLabel(/Notes for Option A/).fill('I like the phone snapshot part');
  await dialog.getByRole('button', { name: /Approve ticked options/ }).click();
  // ADR-039: after picking, a note-for-agent step opens before Review & Apply.
  const noteDlg = page.getByRole('dialog', { name: 'Note for the agent' });
  await expect(noteDlg).toBeVisible();
  await noteDlg.getByLabel(/Note for the agent — where to start/).fill('Start with Settings first, then the rest.');
  await noteDlg.getByRole('button', { name: 'Send note & review approval' }).click();
  const review = page.getByRole('dialog', { name: 'Review changes' });
  await expect(review).toBeVisible();
  await review.getByLabel('Your name (person applying)').fill('AT30 Tester');
  await review.getByLabel('Reason for this change').fill('Picked Option A');
  await review.getByRole('button', { name: 'Apply', exact: true }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PROJECT.md' }).click()]);
  const out = join(mkdtempSync(join(tmpdir(), 'pg-at30b-')), 'PROJECT.md');
  await dl.saveAs(out);
  const applied = JSON.parse(readFileSync(out, 'utf8').match(/```json\r?\n([\s\S]*?)\r?\n```/)![1]);
  const byId = Object.fromEntries(applied.nodes.map((n: { id: string }) => [n.id, n]));
  expect(byId['session-presence'].scope).toBe('approved');
  expect(byId['dashboard-tree'].scope).toBe('approved');
  expect(byId['lan-companion-server'].scope).toBe('proposed');
  expect(byId['decide-monitoring'].description).toContain('I like the phone snapshot part');
  expect(byId['decide-monitoring'].description).toContain('Start with Settings first, then the rest.');
  clean();
});

test('AT31b: standalone brainstorm note writes a request file without any chat prompt (ADR-039)', async ({ page }) => {
  const clean = watch(page);
  await page.goto(APP_URL);
  await page.getByRole('button', { name: 'Load sample' }).click();
  await page.getByRole('button', { name: 'Brainstorm note…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Brainstorm note' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('What do you want to brainstorm?').fill('I want a profile page with avatar upload');
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: 'Send brainstorm note' }).click(),
  ]);
  const out = join(mkdtempSync(join(tmpdir(), 'pg-at31b-')), 'request.md');
  await dl.saveAs(out);
  const text = readFileSync(out, 'utf8');
  expect(text).toContain('# Brainstorm request');
  expect(text).toContain('I want a profile page with avatar upload');
  expect(text).toContain('settle this request as 2+ options');
  clean();
});

test('AT25e: selecting a group shows the lite SVG preview of its children (ADR-030)', async ({ page }) => {
  const clean = watch(page);
  await page.goto(APP_URL);
  await page.getByRole('button', { name: 'Load sample' }).click();
  await page.getByRole('button', { name: 'Show list' }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const preview = page.getByTestId('group-preview');
  await expect(preview).toBeVisible();
  await expect(preview).toContainText('Login');
  await expect(preview).toContainText('Logout');
  await expect(preview.locator('svg')).toBeVisible();
  clean();
});
