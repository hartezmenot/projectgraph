// AT07 — navigation, coverage, accessibility, against the packaged file at 1024×768.
// Interaction is keyboard-driven (focus + Enter/typing) and form-based; no pointer dragging.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const DIST = resolve(process.env.PG_APP_PATH ?? join('dist', 'projectgraph.html'));
const APP_URL = pathToFileURL(DIST).href;
test.beforeAll(() => {
  if (!existsSync(DIST)) throw new Error(`${DIST} is missing: run "npm run build" first.`);
});
test.use({ viewport: { width: 1024, height: 768 } });

const STATUS_WORDS = /Verified|Failed|Blocked|Needs review|In progress|Planned|Proposed|Deferred|Empty group/;

async function enter(page: Page, l: Locator) {
  await l.focus();
  await page.keyboard.press('Enter');
}
function watch(page: Page) {
  const bad: string[] = [];
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) bad.push(r.url()); });
  page.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()); });
  page.on('pageerror', (e) => bad.push(String(e)));
  page.on('dialog', (d) => { bad.push(`dialog: ${d.message()}`); void d.dismiss(); });
  return () => expect(bad).toEqual([]);
}
/** Every visible form control and button has an accessible name. */
async function unlabeled(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const visible = (el: Element) => !!(el as HTMLElement).offsetParent || getComputedStyle(el).position === 'fixed';
    for (const el of document.querySelectorAll('input, select, textarea, button')) {
      if ((el as HTMLInputElement).type === 'hidden' || (el as HTMLElement).hidden || !visible(el)) continue;
      const named = (el.getAttribute('aria-label') ?? '').trim() || el.getAttribute('aria-labelledby') ||
        ((el as HTMLInputElement).labels?.length ?? 0) > 0 || (el.tagName === 'BUTTON' && (el.textContent ?? '').trim());
      if (!named) out.push(el.outerHTML.slice(0, 120));
    }
    return out;
  });
}
async function noHorizontalOverflow(page: Page) {
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(w, 'no horizontal page overflow at 1024 px').toBeLessThanOrEqual(1024);
}
async function inViewport(l: Locator) {
  const b = (await l.boundingBox())!;
  expect(b.y, 'top inside viewport').toBeGreaterThanOrEqual(0);
  expect(b.x, 'left inside viewport').toBeGreaterThanOrEqual(0);
  expect(b.y + b.height, 'bottom inside viewport').toBeLessThanOrEqual(768);
  expect(b.x + b.width, 'right inside viewport').toBeLessThanOrEqual(1024);
}

test('AT07: search, filters, keyboard selection/editing, review/apply/export, focus, labels, 1024×768', async ({ page }) => {
  const clean = watch(page);
  await page.context().setOffline(true);
  await page.goto(APP_URL);
  await enter(page, page.getByRole('button', { name: 'Load sample' }));
  await expect(page.getByText('Sample workspace — planning only')).toBeVisible();
  await noHorizontalOverflow(page);
  expect(await unlabeled(page), 'unlabeled controls (graph view)').toEqual([]);

  // Visible keyboard focus: Tab from the top lands on a control with the focus outline.
  await page.locator('body').focus();
  await page.keyboard.press('Tab');
  const focusStyle = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const s = getComputedStyle(el);
    return { tag: el.tagName, outline: `${s.outlineStyle} ${s.outlineWidth}` };
  });
  expect(focusStyle.outline, `focus ring on ${focusStyle.tag}`).toMatch(/^solid [1-9]/);

  // Color alone never conveys status: every node card and the legend carry text.
  const cards = page.getByTestId('graph').locator('.pg-node-status');
  await expect(cards).toHaveCount(5);
  for (const t of await cards.allTextContents()) expect(t).toMatch(STATUS_WORDS);
  for (const t of await page.locator('.legend .badge').allTextContents()) expect(t.trim().length).toBeGreaterThan(2);

  // Filters: counts stay global; hidden edges follow hidden endpoints.
  const footer = page.locator('footer.footer');
  const countsBefore = await footer.textContent();
  const search = page.getByRole('searchbox', { name: 'Search title or ID' });
  await search.focus();
  await page.keyboard.type('log');
  await expect(page.getByTestId('graph').locator('.react-flow__node')).toHaveCount(2); // Login, Logout
  await expect(page.getByTestId('graph').locator('.react-flow__edge')).toHaveCount(1); // logout depends_on login; contains edges hidden with Settings
  await expect(footer).toHaveText(countsBefore ?? '');

  await enter(page, page.getByRole('button', { name: 'Show list' }));
  const list = page.getByRole('table', { name: 'Nodes' });
  await expect(list.locator('tbody tr')).toHaveCount(2);
  await search.fill('change-dir'); // by ID
  await expect(list.locator('tbody tr')).toHaveCount(1);
  await expect(list.getByRole('button', { name: 'Change directory' })).toBeVisible();
  await search.fill('log');
  await page.getByLabel('Scope filter').selectOption('proposed'); // combined: nothing matches
  await expect(list.getByText('No nodes match.')).toBeVisible();
  await page.getByLabel('Scope filter').selectOption('all');
  await page.getByLabel('Status filter').selectOption('proposed');
  await search.fill('');
  await expect(list.locator('tbody tr')).toHaveCount(1); // only the proposed leaf
  await page.getByLabel('Status filter').selectOption('all');
  await expect(footer).toHaveText(countsBefore ?? '');

  // Select every leaf and group from the list with the keyboard.
  const insp = page.getByRole('complementary', { name: 'Node inspector' });
  for (const title of ['Settings', 'Login', 'Logout', 'Change directory', 'Backup settings']) {
    await enter(page, list.getByRole('button', { name: title, exact: true }));
    await expect(insp.getByRole('heading', { name: title })).toBeVisible();
  }
  expect(await unlabeled(page), 'unlabeled controls (list + inspector)').toEqual([]);
  await noHorizontalOverflow(page);

  // Delete while typing does not delete a node; Delete outside a field asks first.
  await enter(page, list.getByRole('button', { name: 'Logout', exact: true }));
  const title = insp.getByLabel('Title');
  await title.focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Delete');
  await page.keyboard.press('Backspace');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(list.getByRole('button', { name: 'Logout', exact: true })).toBeVisible();
  await list.getByRole('button', { name: 'Logout', exact: true }).focus();
  await page.keyboard.press('Delete');
  const del = page.getByRole('dialog', { name: /Delete feature “Logout”\?/ });
  await expect(del).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(del).toBeHidden();
  await expect(list.getByRole('button', { name: 'Logout', exact: true })).toBeVisible();

  // Edit a criterion by keyboard, save to draft.
  await title.fill('Logout'); // restore the title touched above
  const crit = insp.getByLabel('Criterion 1 text');
  await crit.focus();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Logging out ends the session on this device.');
  await enter(page, insp.getByRole('button', { name: 'Save to draft' }));
  await expect(page.getByTestId('doc-state')).toHaveText('Draft changes');

  // Create a relation with the form.
  await insp.getByRole('combobox', { name: 'Direction', exact: true }).selectOption('out');
  await insp.getByRole('combobox', { name: 'Relation', exact: true }).selectOption('related');
  await insp.getByRole('combobox', { name: 'Other node', exact: true }).selectOption('change-directory');
  await enter(page, insp.getByRole('button', { name: 'Add relation' }));

  // Escape leaves the draft unapplied; the review dialog fits 1024×768.
  await enter(page, page.getByRole('button', { name: 'Review changes' }));
  const review = page.getByRole('dialog', { name: 'Review changes' });
  await expect(review).toBeVisible();
  await inViewport(review);
  await inViewport(review.getByRole('button', { name: 'Apply', exact: true }));
  expect(await unlabeled(page), 'unlabeled controls (review dialog)').toEqual([]);
  await page.keyboard.press('Escape');
  await expect(review).toBeHidden();
  await expect(page.getByTestId('doc-state')).toHaveText('Draft changes');
  await expect(page.getByText('rev 0')).toBeVisible();

  // Review, apply and export by keyboard.
  await enter(page, page.getByRole('button', { name: 'Review changes' }));
  await review.getByLabel('Your name (person applying)').focus();
  await page.keyboard.type('Keyboard Tester');
  await review.getByLabel('Reason for this change').focus();
  await page.keyboard.type('AT07 keyboard-only edit');
  await enter(page, review.getByRole('button', { name: 'Apply', exact: true }));
  await expect(review).toBeHidden();
  await expect(page.getByText('rev 1')).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent('download'), enter(page, page.getByRole('button', { name: 'Download PROJECT.md' }))]);
  const out = join(mkdtempSync(join(tmpdir(), 'pg-at07-')), 'PROJECT.md');
  await dl.saveAs(out);
  const md = readFileSync(out, 'utf8');
  const data = JSON.parse(md.match(/```json\r?\n([\s\S]*?)\r?\n```/)![1]);
  expect(data.revision).toBe(1);
  expect(data.nodes.find((n: { id: string }) => n.id === 'logout').criteria[0].text).toBe('Logging out ends the session on this device.');
  expect(data.edges).toContainEqual(expect.objectContaining({ type: 'related', source: 'change-directory', target: 'logout' }));

  // Essential top-bar controls are reachable at 1024×768.
  for (const name of ['Import/reload', 'Review proposal…', 'Download PROJECT.md', 'Download handoff', 'Add node', 'Show graph']) {
    const b = page.getByRole('button', { name, exact: true });
    await b.scrollIntoViewIfNeeded();
    await expect(b, name).toBeInViewport();
  }
  await noHorizontalOverflow(page);
  clean();
});
