// Native installed Firefox (161.0): proposal review, handoff/continuation/decision downloads.
// Uses geckodriver/W3C WebDriver against the packaged HTML through file://.
const { Builder, By, until, Select } = require('selenium-webdriver');
const firefox = require('selenium-webdriver/firefox');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');

const ROOT = '/tmp/opencode/pg-native';
const EVIDENCE = path.join(ROOT, 'evidence');
const GECKO = path.join(ROOT, 'geckodriver');
const APP_DIR = path.join(ROOT, 'PG test ü');
const APP = path.join(APP_DIR, 'projectgraph.html');
const DL = path.join(ROOT, 'downloads-adoption');
const LOG = path.join(ROOT, 'geckodriver-adoption.log');
const PROPOSAL = '/mnt/win/ProjectGraph/tests/fixtures/adoption-repo/.projectgraph/proposals/PROJECT.proposed.md';
for (const d of [EVIDENCE, DL]) fs.mkdirSync(d, { recursive: true });
const APP_URL = pathToFileURL(APP).href;

const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!cond) throw new Error(`CHECK FAILED: ${name}${detail ? ' — ' + detail : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function waitForPort(port, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get({ host: '127.0.0.1', port, path: '/status' }, (res) => { res.resume(); res.on('end', resolve); });
      req.on('error', () => (Date.now() - start > timeoutMs ? reject(new Error('geckodriver did not start')) : setTimeout(attempt, 150)));
    };
    attempt();
  });
}
function optionsFor(dir) {
  const o = new firefox.Options();
  o.setBinary('/usr/bin/firefox');
  o.addArguments('-headless');
  o.setPreference('browser.download.folderList', 2);
  o.setPreference('browser.download.dir', dir);
  o.setPreference('browser.download.useDownloadDir', true);
  o.setPreference('browser.download.alwaysOpenPanel', false);
  o.setPreference('browser.download.manager.showWhenStarting', false);
  o.setPreference('browser.helperApps.neverAsk.saveToDisk', 'text/markdown,text/plain,application/octet-stream,application/x-markdown');
  return o;
}
async function makeDriver(dir) {
  const d = await new Builder().forBrowser('firefox').usingServer('http://127.0.0.1:4444').setFirefoxOptions(optionsFor(dir)).build();
  await d.manage().setTimeouts({ implicit: 0, pageLoad: 30000, script: 30000 });
  await d.manage().window().setRect({ width: 1280, height: 900 });
  return d;
}
async function find(d, loc, timeout = 10000) {
  const el = await d.wait(until.elementLocated(loc), timeout);
  await d.wait(until.elementIsVisible(el), timeout);
  return el;
}
async function click(d, loc) { const el = await find(d, loc); await el.click(); return el; }
async function fill(el, text) { await el.clear(); await el.sendKeys(text); }
function xpathLit(s) {
  if (!s.includes("'")) return `'${s}'`;
  if (!s.includes('"')) return `"${s}"`;
  return `concat('${s.split("'").join("',\"'\",'")}')`;
}
async function field(root, label) {
  return root.findElement(By.xpath(`.//label[.//span[normalize-space(.)=${xpathLit(label)}]]//input | .//label[.//span[normalize-space(.)=${xpathLit(label)}]]//select | .//label[.//span[normalize-space(.)=${xpathLit(label)}]]//textarea`));
}
async function button(root, text) { return root.findElement(By.xpath(`.//button[normalize-space(.)=${xpathLit(text)}]`)); }
async function dialog(d, title) { return find(d, By.xpath(`//div[@role='dialog'][.//h2[normalize-space(.)=${xpathLit(title)}]]`)); }
async function waitGone(d, el) { await d.wait(until.stalenessOf(el), 10000); }
async function textOf(d, loc) { return (await find(d, loc)).getText(); }
async function shot(d, name) { fs.writeFileSync(path.join(EVIDENCE, name + '.png'), Buffer.from(await d.takeScreenshot(), 'base64')); }
async function waitFile(dir, name, timeout = 20000) {
  const p = path.join(dir, name);
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fs.existsSync(p) && fs.statSync(p).size > 0) { await sleep(300); return p; }
    await sleep(200);
  }
  throw new Error(`download ${p} did not appear`);
}
async function uploadHidden(d, selector, file) {
  const input = await d.findElement(By.css(selector));
  await d.executeScript("arguments[0].hidden=false; Object.assign(arguments[0].style,{display:'block',position:'fixed',left:'10px',top:'10px',width:'240px',height:'30px',opacity:'1',zIndex:'99999'});", input);
  await input.sendKeys(file);
}

(async () => {
  fs.writeFileSync(LOG, '');
  const out = fs.openSync(LOG, 'a');
  const gecko = spawn(GECKO, ['--port', '4444', '--log', 'debug'], { stdio: ['ignore', out, out] });
  await waitForPort(4444);
  let driver;
  try {
    driver = await makeDriver(DL);
    await driver.get(APP_URL);
    await find(driver, By.css('h1'));
    const caps = await driver.getCapabilities();
    check('Installed native Firefox', caps.getBrowserName() === 'firefox' && caps.getBrowserVersion() === '161.0', caps.getBrowserVersion());

    await uploadHidden(driver, '[data-testid="proposal-input"]', PROPOSAL);
    const prop = await find(driver, By.xpath("//div[@role='dialog'][.//h2[contains(normalize-space(.), 'Review proposal for')]]"), 15000);
    check('Proposal review opens', (await prop.getText()).includes('start a new project at revision 0'), 'first-adoption notice present');
    const boxes = await prop.findElements(By.css('input[type="checkbox"]'));
    const checked = [];
    for (const b of boxes) if (await b.isSelected()) checked.push(b);
    check('Proposal items are selectable', boxes.length > 0 && checked.length > 0, `${checked.length}/${boxes.length} checked by default`);
    // Deselect the last default-selected item to exercise selective acceptance.
    const last = checked[checked.length - 1];
    await last.click();
    const checkedAfter = (await prop.findElements(By.css('input[type="checkbox"]'))).filter(async () => true);
    let selectedAfter = 0;
    for (const b of checkedAfter) if (await b.isSelected()) selectedAfter++;
    check('Items can be deselected before accepting', selectedAfter === checked.length - 1, `${checked.length} -> ${selectedAfter}`);
    await shot(driver, '10-proposal-review');
    await (await button(prop, 'Add selected to draft')).click();
    await waitGone(driver, prop);
    await driver.wait(async () => (await textOf(driver, By.css('[data-testid="doc-state"]'))).trim() === 'Draft changes', 10000);

    await click(driver, By.xpath("//button[normalize-space(.)='Review changes']"));
    const review = await dialog(driver, 'Review changes');
    await fill(await field(review, 'Your name (person applying)'), 'Native Firefox Tester');
    await fill(await field(review, 'Reason for this change'), 'Native Linux adoption smoke test');
    await (await button(review, 'Apply')).click();
    await waitGone(driver, review);
    check('Adoption draft applies as revision 1', (await driver.getPageSource()).includes('rev 1'));

    await click(driver, By.xpath("//button[normalize-space(.)='Download PROJECT.md']"));
    const projFile = await waitFile(DL, 'PROJECT.md');
    const md = fs.readFileSync(projFile, 'utf8');
    const data = JSON.parse(md.split('```json\n')[1].split('\n```')[0]);
    const leaves = data.nodes.filter((n) => n.kind !== 'group');
    check('Adopted project identity and revision', data.id === 'notes-cli' && data.revision === 1 && data.history.length === 1, `id=${data.id} rev=${data.revision}`);
    check('Adopted nodes are present', data.nodes.length === 9, `${data.nodes.length} nodes`);
    check('Every adopted leaf stays proposed', leaves.length > 0 && leaves.every((n) => n.scope === 'proposed'), leaves.map((n) => `${n.id}:${n.scope}`).join(' '));
    check('No agent-written evidence or reviews', data.evidence.length === 0 && data.reviews.length === 0, `evidence=${data.evidence.length} reviews=${data.reviews.length}`);
    check('No node is verified', !md.includes('"verified"') && !/Verified — human reviewed/.test(md));

    await click(driver, By.xpath("//button[normalize-space(.)='Download handoff']"));
    const hd = await dialog(driver, 'Download handoff');
    await fill(await field(hd, 'Author'), 'Native Firefox Tester');
    await fill(await field(hd, 'Session summary'), 'Native Linux adoption smoke test');
    await fill(await field(hd, 'Exact next action'), 'A human reviews the adoption proposal.');
    await shot(driver, '11-handoff-dialog');
    await (await button(hd, 'Download HANDOFF.md')).click();
    await waitGone(driver, hd);
    const handoff = fs.readFileSync(await waitFile(DL, 'HANDOFF.md'), 'utf8');
    check('Handoff uses applied revision and honest defaults', handoff.includes('revision 1') && handoff.includes('Not supplied') && handoff.includes('Tests executed by the editor: none') === false, 'revision + Not supplied');
    check('Handoff does not claim tests passed', !/tests? passed|all tests pass/i.test(handoff), 'no false pass claim');

    await click(driver, By.xpath("//button[normalize-space(.)='Continuation snapshot']"));
    const cont = fs.readFileSync(await waitFile(DL, 'CONTINUATION.proposed.md'), 'utf8');
    check('Continuation snapshot is labelled proposed', cont.includes('Status: Proposed snapshot') && cont.includes('Tests executed by the editor: none') && cont.includes('## Revision log'), 'sections present');

    await click(driver, By.xpath("//button[normalize-space(.)='Decision entry']"));
    const dec = await dialog(driver, 'Decision entry');
    await fill(await field(dec, 'Decision ID (e.g. ADR-007)'), 'ADR-900');
    await fill(await field(dec, 'Title'), 'Native Firefox smoke decision');
    await fill(await field(dec, 'Decision'), 'Record the native Linux Firefox smoke test.');
    await fill(await field(dec, 'Reason'), 'Linux takeover verification.');
    await fill(await field(dec, 'Approved by'), 'Native Firefox Tester');
    await (await button(dec, 'Download entry')).click();
    await waitGone(driver, dec);
    const decision = fs.readFileSync(await waitFile(DL, 'DECISION-ADR-900.md'), 'utf8');
    check('Decision entry is append-shaped', decision.trimStart().startsWith('## ADR-900') && decision.includes('### Decision') && decision.includes('### Reason') && decision.includes('### Consequences'), 'entry sections present');

    const resources = await driver.executeScript("return performance.getEntriesByType('resource').map(e => e.name);");
    check('No runtime network requests', resources.every((u) => /^(file|data|blob):/.test(u)), JSON.stringify(resources));
    await shot(driver, '12-adoption-applied');

    fs.writeFileSync(path.join(EVIDENCE, 'native-firefox-adoption-report.json'), JSON.stringify({
      when: new Date().toISOString(),
      browser: { name: caps.getBrowserName(), version: caps.getBrowserVersion(), binary: '/usr/bin/firefox', driver: 'geckodriver 0.37.0' },
      app: APP_URL,
      htmlSha256: crypto.createHash('sha256').update(fs.readFileSync(APP)).digest('hex'),
      resources,
      results,
    }, null, 2));
    console.log('\nALL NATIVE FIREFOX ADOPTION/HANDOFF CHECKS PASSED');
  } finally {
    if (driver) { try { await driver.quit(); } catch (e) { console.error('quit:', e.message); } }
    gecko.kill('SIGTERM');
  }
})().catch((e) => { console.error('\nNATIVE FIREFOX ADOPTION TEST FAILED'); console.error(e.stack || e); process.exitCode = 1; });
