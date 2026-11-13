// AT18 — bounded performance and limits, against the packaged file (file://, offline).
import { expect, test, type Page } from '@playwright/test';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const DIST = resolve(process.env.PG_APP_PATH ?? join('dist', 'projectgraph.html'));
const APP_URL = pathToFileURL(DIST).href;
test.beforeAll(() => {
  if (!existsSync(DIST)) throw new Error(`${DIST} is missing: run "npm run build" first.`);
});

const pad = (n: number, w = 3) => String(n).padStart(w, '0');
const lorem = (n: number) => 'Synthetic AT18 description text. '.repeat(Math.ceil(n / 34)).slice(0, n);

/** Valid project with `groups` groups, `leaves` features and exactly the requested edge mix. */
function bigProject(opts: { groups?: number; leaves?: number; extraRelated?: number; id?: string } = {}) {
  const G = opts.groups ?? 20;
  const L = opts.leaves ?? 180;
  const nodes = [];
  for (let g = 1; g <= G; g++) {
    nodes.push({ id: `g${pad(g, 2)}`, kind: 'group', title: `Area ${g}`, description: lorem(200), scope: 'approved', workflow: 'planned', contentVersion: 1, criteria: [], sourcePaths: [], position: { x: (g - 1) * 300, y: 0 } });
  }
  for (let i = 1; i <= L; i++) {
    nodes.push({
      id: `l${pad(i)}`, kind: 'feature', title: `Feature ${i}`, description: lorem(1500),
      scope: i % 3 === 0 ? 'proposed' : 'approved', workflow: 'planned', contentVersion: 1,
      criteria: [{ id: 'c1', text: `Feature ${i} behaves as specified.` }], sourcePaths: [`src/feature-${i}.ts`],
      position: { x: ((i - 1) % 20) * 300, y: 200 + Math.floor((i - 1) / 20) * 160 },
    });
  }
  const edges = [];
  for (let i = 1; i <= L; i++) edges.push({ id: `c-${i}`, type: 'contains', source: `g${pad(((i - 1) % G) + 1, 2)}`, target: `l${pad(i)}` }); // 180
  for (let i = 11; i <= 160; i++) edges.push({ id: `d-${i}`, type: 'depends_on', source: `l${pad(i)}`, target: `l${pad(i - 10)}` }); // 150
  const related = 70 + (opts.extraRelated ?? 0);
  for (let i = 1; i <= related; i++) edges.push({ id: `r-${i}`, type: 'related', source: `l${pad(i)}`, target: `l${pad(i + 1)}` });
  return {
    schemaVersion: 1, id: opts.id ?? 'at18-large', title: 'AT18 large project', revision: 0, sourceRef: 'unversioned', updatedAt: '2026-11-12T00:00:00Z',
    viewport: { x: 0, y: 0, zoom: 0.3 }, nodes, edges, evidence: [], reviews: [], history: [],
  };
}
function writeDoc(project: unknown, narrative = '# AT18\n\nSynthetic large project.\n\n'): string {
  const dir = mkdtempSync(join(tmpdir(), 'pg-at18-'));
  const f = join(dir, 'PROJECT.md');
  writeFileSync(f, `${narrative}<!-- projectgraph:data:start -->\n\`\`\`json\n${JSON.stringify(project, null, 2)}\n\`\`\`\n<!-- projectgraph:data:end -->\n`);
  return f;
}

function watch(page: Page) {
  const external: string[] = [];
  const errors: string[] = [];
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) external.push(r.url()); });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  return () => {
    expect(external, 'network requests').toEqual([]);
    expect(errors, 'console errors').toEqual([]);
  };
}
async function open(page: Page) {
  await page.context().setOffline(true);
  await page.goto(APP_URL);
  await expect(page.getByRole('heading', { name: 'ProjectGraph' })).toBeVisible();
}
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

/** Clicks the first button with exactly this text inside the page and returns ms until the next painted frame. */
async function timedClick(page: Page, scope: string, text: string): Promise<number> {
  return page.evaluate(async ([scopeSel, label]) => {
    const root = document.querySelector(scopeSel) ?? document;
    const btn = [...root.querySelectorAll('button')].find((b) => b.textContent?.trim() === label) as HTMLButtonElement | undefined;
    if (!btn) throw new Error(`button "${label}" not found`);
    const t0 = performance.now();
    btn.click();
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    return performance.now() - t0;
  }, [scope, text] as const);
}

test('AT18: 200 nodes / 400 edges — import-to-interactive and edit response', async ({ page }, info) => {
  const clean = watch(page);
  const p = bigProject();
  expect(p.nodes).toHaveLength(200);
  expect(p.edges).toHaveLength(400);
  const file = writeDoc(p);
  await open(page);

  const t0 = Date.now();
  await page.getByTestId('import-input').setInputFiles(file);
  await expect(page.getByTestId('doc-state')).toHaveText('Matches imported file');
  await expect(page.getByTestId('graph').locator('.react-flow__node')).toHaveCount(200);
  await page.getByRole('button', { name: 'Show list' }).click();
  await expect(page.getByRole('table', { name: 'Nodes' }).getByRole('button', { name: 'Feature 100', exact: true })).toBeVisible();
  const importMs = Date.now() - t0;

  // Edit response: select a node from the list, then save a title edit to the draft.
  const select: number[] = [];
  const save: number[] = [];
  const insp = page.getByRole('complementary', { name: 'Node inspector' });
  for (let k = 0; k < 7; k++) {
    const title = `Feature ${50 + k}`;
    select.push(await timedClick(page, 'table[aria-label="Nodes"]', title));
    await expect(insp.getByRole('heading', { name: title })).toBeVisible();
    await insp.getByLabel('Title').fill(`${title} (edited)`);
    save.push(await timedClick(page, 'aside', 'Save to draft'));
    await expect(page.getByTestId('doc-state')).toHaveText('Draft changes');
  }
  const result = { importToInteractiveMs: importMs, selectMedianMs: Math.round(median(select)), saveMedianMs: Math.round(median(save)), selectMs: select.map(Math.round), saveMs: save.map(Math.round) };
  info.annotations.push({ type: 'AT18 timings', description: JSON.stringify(result) });
  console.log('AT18 timings', JSON.stringify(result));
  expect(importMs, 'import-to-interactive target ≤ 3000 ms').toBeLessThanOrEqual(3000);
  expect(result.selectMedianMs, 'selection target ≤ 100 ms').toBeLessThanOrEqual(100);
  expect(result.saveMedianMs, 'edit target ≤ 100 ms').toBeLessThanOrEqual(100);
  clean();
});

test('AT18: over-limit files are refused explicitly and the open project is kept', async ({ page }) => {
  const clean = watch(page);
  await open(page);
  await page.getByRole('button', { name: 'Load sample' }).click();
  await expect(page.getByText('Sample workspace — planning only')).toBeVisible();
  const stateBefore = await page.getByTestId('doc-state').textContent();

  const cases: [string, string, RegExp][] = [
    ['201 nodes', writeDoc(bigProject({ leaves: 181 })), /200/],
    ['401 edges', writeDoc(bigProject({ extraRelated: 1 })), /400/],
    ['over 2 MiB', writeDoc(bigProject({ leaves: 10 }), `# Big\n\n${'x'.repeat(2_100_000)}\n\n`), /2,097,152 bytes/],
  ];
  for (const [name, file, msg] of cases) {
    await page.getByTestId('import-input').setInputFiles(file);
    const alert = page.getByRole('alert').filter({ hasText: 'was not loaded' });
    await expect(alert, name).toContainText(msg);
    await expect(page.getByText('Sample workspace — planning only'), name).toBeVisible();
    await expect(page.getByTestId('doc-state'), name).toHaveText(stateBefore ?? '');
    await expect(page.getByText('AT18 large project'), name).toHaveCount(0);
  }
  clean();
});
