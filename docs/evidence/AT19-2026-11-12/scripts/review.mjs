// AT19 review step: drives the BUILT dist/projectgraph.html (file://, offline) in Microsoft Edge.
// A script stands in for the human reviewer; it is labelled as such in the history it writes.
// usage: node review.mjs <mode: adopt|readopt|probe> <repo> <proposalFile> [approveTitle,...]
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
const require = createRequire('E:/ProjectGraph/projectgraph-v0.1-spec-pack/package.json');
const { chromium } = require('@playwright/test');

const [mode, repo, proposalFile, approveCsv = '', tickCsv = ''] = process.argv.slice(2);
const APP = pathToFileURL('E:/ProjectGraph/projectgraph-v0.1-spec-pack/dist/projectgraph.html').href;
const REVIEWER = 'AT19 scripted reviewer (stands in for the human)';
const projectMd = join(repo, '.projectgraph', 'PROJECT.md');

const browser = await chromium.launch({ channel: 'msedge' });
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1400, height: 900 } });
await ctx.setOffline(true);
const page = await ctx.newPage();
const external = [], errors = [];
page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) external.push(r.url()); });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('dialog', (d) => { errors.push('dialog: ' + d.message()); void d.dismiss(); });

await page.goto(APP);
await page.getByRole('heading', { name: 'ProjectGraph' }).waitFor();
if (mode !== 'adopt') {
  await page.getByTestId('import-input').setInputFiles(projectMd);
  await page.getByTestId('doc-state').filter({ hasText: 'Matches imported file' }).waitFor();
  console.log('opened PROJECT.md (Matches imported file)');
}
await page.getByTestId('proposal-input').setInputFiles(proposalFile);
const dlg = page.getByRole('dialog', { name: /Review proposal for/ });
await dlg.waitFor();
console.log('SUMMARY:', (await dlg.locator('.sticky-summary').innerText()).trim());
const items = await dlg.locator('li.proposal-item').evaluateAll((lis) =>
  lis.map((li) => ({ conflict: li.classList.contains('conflict'), checked: li.querySelector('input[type=checkbox]')?.checked ?? false, text: li.innerText.replace(/\s+/g, ' ').trim().slice(0, 260) })));
for (const it of items) if (mode !== 'adopt' || it.conflict || /duplicate/i.test(it.text)) console.log(` ${it.conflict ? 'FLAGGED' : 'item'} [${it.checked ? 'x' : ' '}] ${it.text}`);
console.log(`items: ${items.length}, flagged: ${items.filter((i) => i.conflict).length}, preselected: ${items.filter((i) => i.checked).length}`);

if (mode === 'probe') {
  await dlg.getByRole('button', { name: 'Cancel' }).click();
} else {
  if (mode === 'adopt') {
    // Reviewer confirms the proposed sourceRef is the clean HEAD commit that was inspected.
    await dlg.locator('li.proposal-item', { hasText: 'sourceRef (code snapshot under review)' }).getByRole('checkbox').check();
    console.log('reviewer ticked flagged sourceRef item ->', (await dlg.locator('.sticky-summary').innerText()).trim());
  }
  const ticks = tickCsv ? tickCsv.split(',') : [];
  for (const t of ticks) {
    await dlg.locator('li.proposal-item', { hasText: t }).first().getByRole('checkbox').check();
    console.log(`reviewer ticked "${t}" ->`, (await dlg.locator('.sticky-summary').innerText()).trim());
  }
  const selectedCount = items.filter((i) => i.checked).length + (mode === 'adopt' ? 1 : 0) + ticks.length;
  if (selectedCount) {
    await dlg.getByRole('button', { name: 'Add selected to draft' }).click();
    await dlg.waitFor({ state: 'hidden' });
  } else {
    await dlg.getByRole('button', { name: 'Cancel' }).click();
  }
  const approve = approveCsv ? approveCsv.split(',') : [];
  if (approve.length) {
    await page.getByRole('button', { name: 'Show list' }).click();
    const insp = page.getByRole('complementary', { name: 'Node inspector' });
    for (const title of approve) {
      await page.getByRole('table', { name: 'Nodes' }).getByRole('button', { name: title, exact: true }).click();
      await insp.getByRole('heading', { name: title }).waitFor();
      await insp.getByLabel('Scope').selectOption('approved');
      await insp.getByRole('button', { name: 'Save to draft' }).click();
    }
  }
  if (selectedCount || approve.length) {
    await page.getByRole('button', { name: 'Review changes' }).click();
    const rv = page.getByRole('dialog', { name: 'Review changes' });
    await rv.getByLabel('Your name (person applying)').fill(REVIEWER);
    await rv.getByLabel('Reason for this change').fill(mode === 'adopt' ? 'Accept adoption baseline; approve core commands and storage' : 'Re-adoption refresh: accept non-conflicting items');
    await rv.getByRole('button', { name: 'Apply', exact: true }).click();
    await rv.waitFor({ state: 'hidden' });
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PROJECT.md' }).click()]);
    await dl.saveAs(projectMd);
    console.log('downloaded ->', projectMd);
  } else {
    console.log('nothing selected; PROJECT.md left unchanged');
  }
}
console.log('external requests:', JSON.stringify(external), 'errors:', JSON.stringify(errors));
console.log('browser:', browser.version());
await browser.close();
if (external.length || errors.length) process.exit(1);
