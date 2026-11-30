// Native installed Firefox (161.0) smoke test for the built ProjectGraph HTML.
// Drives Firefox through geckodriver/W3C WebDriver. This is the installed browser,
// not Playwright's patched Firefox engine. Runs the AT01/AT02 journey from a
// path containing spaces and non-ASCII characters.
const { Builder, By, until, Select } = require('selenium-webdriver');
const firefox = require('selenium-webdriver/firefox');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { pathToFileURL } = require('node:url');

const ROOT = '/tmp/opencode/pg-native';
const EVIDENCE = path.join(ROOT, 'evidence');
const GECKO = path.join(ROOT, 'geckodriver');
const APP_DIR = path.join(ROOT, 'PG test ü');
const APP = path.join(APP_DIR, 'projectgraph.html');
const DL1 = path.join(ROOT, 'downloads-1');
const DL2 = path.join(ROOT, 'downloads-2');
const LOG = path.join(ROOT, 'geckodriver.log');

for (const d of [EVIDENCE, APP_DIR, DL1, DL2]) fs.mkdirSync(d, { recursive: true });
const SRC = process.env.PG_NATIVE_SOURCE || '/mnt/win/ProjectGraph/dist/projectgraph.html';
fs.copyFileSync(SRC, APP);
console.log(`source artifact: ${SRC}`);
const APP_URL = pathToFileURL(APP).href;

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}
function check(name, cond, detail) {
  record(name, !!cond, detail);
  if (!cond) throw new Error(`CHECK FAILED: ${name}${detail ? ' — ' + detail : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function waitForPort(port, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get({ host: '127.0.0.1', port, path: '/status' }, (res) => {
        res.resume();
        res.on('end', () => resolve());
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) reject(new Error('geckodriver did not start'));
        else setTimeout(attempt, 150);
      });
    };
    attempt();
  });
}

function optionsFor(downloadDir) {
  const o = new firefox.Options();
  o.setBinary('/usr/bin/firefox');
  o.addArguments('-headless');
  o.setPreference('browser.download.folderList', 2);
  o.setPreference('browser.download.dir', downloadDir);
  o.setPreference('browser.download.useDownloadDir', true);
  o.setPreference('browser.download.alwaysOpenPanel', false);
  o.setPreference('browser.download.manager.showWhenStarting', false);
  o.setPreference('browser.helperApps.neverAsk.saveToDisk', 'text/markdown,text/plain,application/octet-stream,application/x-markdown');
  o.setPreference('devtools.console.stdout.content', true);
  return o;
}

async function makeDriver(downloadDir) {
  const driver = await new Builder()
    .forBrowser('firefox')
    .usingServer('http://127.0.0.1:4444')
    .setFirefoxOptions(optionsFor(downloadDir))
    .build();
  await driver.manage().setTimeouts({ implicit: 0, pageLoad: 30000, script: 30000 });
  await driver.manage().window().setRect({ width: 1280, height: 900 });
  return driver;
}

async function find(driver, locator, timeout = 10000) {
  const el = await driver.wait(until.elementLocated(locator), timeout);
  await driver.wait(until.elementIsVisible(el), timeout);
  return el;
}
async function click(driver, locator) {
  const el = await find(driver, locator);
  await el.click();
  return el;
}
async function fill(el, text) {
  await el.clear();
  await el.sendKeys(text);
}
async function field(root, label) {
  return root.findElement(By.xpath(
    `.//label[.//span[normalize-space(.)=${xpathLit(label)}]]//input | .//label[.//span[normalize-space(.)=${xpathLit(label)}]]//select | .//label[.//span[normalize-space(.)=${xpathLit(label)}]]//textarea`,
  ));
}
function xpathLit(s) {
  if (!s.includes("'")) return `'${s}'`;
  if (!s.includes('"')) return `"${s}"`;
  return `concat('${s.split("'").join("',\"'\",'")}')`;
}
async function button(root, text) {
  return root.findElement(By.xpath(`.//button[normalize-space(.)=${xpathLit(text)}]`));
}
async function dialog(driver, title) {
  return find(driver, By.xpath(`//div[@role='dialog'][.//h2[normalize-space(.)=${xpathLit(title)}]]`));
}
async function waitGone(driver, el, timeout = 10000) {
  await driver.wait(until.stalenessOf(el), timeout);
}
async function textOf(driver, locator) {
  const el = await find(driver, locator);
  return (await el.getText()).trim();
}
async function shot(driver, name) {
  const b64 = await driver.takeScreenshot();
  fs.writeFileSync(path.join(EVIDENCE, name + '.png'), Buffer.from(b64, 'base64'));
}
async function resources(driver) {
  return driver.executeScript("return performance.getEntriesByType('resource').map(e => e.name);");
}
async function waitFile(dir, name, timeout = 20000) {
  const p = path.join(dir, name);
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fs.existsSync(p) && fs.statSync(p).size > 0) {
      await sleep(300); // let the writer finish
      return p;
    }
    await sleep(200);
  }
  throw new Error(`download ${p} did not appear`);
}

(async () => {
  fs.writeFileSync(LOG, '');
  const geckoOut = fs.openSync(LOG, 'a');
  const gecko = spawn(GECKO, ['--port', '4444', '--log', 'debug'], { stdio: ['ignore', geckoOut, geckoOut] });
  await waitForPort(4444);
  console.log(`geckodriver ready; app: ${APP_URL}`);

  let driver;
  try {
    // ---------------- Session 1: create, edit, drag, apply, download ----------------
    driver = await makeDriver(DL1);
    await driver.get(APP_URL);
    await find(driver, By.css('h1'));
    check('Native Firefox loads file:// app', (await driver.getTitle()).includes('ProjectGraph'), await driver.getTitle());
    const caps = await driver.getCapabilities();
    check('Browser is installed Mozilla Firefox', caps.getBrowserName() === 'firefox', JSON.stringify({ browserName: caps.getBrowserName(), browserVersion: caps.getBrowserVersion(), platform: caps.getPlatform() }));
    await shot(driver, '01-start');

    await click(driver, By.xpath("//button[normalize-space(.)='Create project']"));
    const create = await dialog(driver, 'Create project');
    await fill(await field(create, 'Project name'), 'Demo project');
    await fill(await field(create, 'Stable project ID'), 'demo-project');
    await (await button(create, 'Create')).click();
    await waitGone(driver, create);
    await find(driver, By.xpath("//strong[normalize-space(.)='Demo project']"));

    async function addNode(kind, title) {
      await click(driver, By.xpath("//button[normalize-space(.)='Add node']"));
      const d = await dialog(driver, 'Add node');
      await new Select(await field(d, 'Kind')).selectByValue(kind);
      await fill(await field(d, 'Title'), title);
      await (await button(d, 'Add to draft')).click();
      await waitGone(driver, d);
    }
    await addNode('group', 'Settings');
    await addNode('feature', 'Logout');

    const insp = () => find(driver, By.css('aside[aria-label="Node inspector"]'));
    await find(driver, By.xpath("//aside[@aria-label='Node inspector']//h2[normalize-space(.)='Logout']"));
    await new Select(await field(await insp(), 'Scope')).selectByValue('approved');
    await (await button(await insp(), 'Add criterion')).click();
    await fill(await (await insp()).findElement(By.css('input[aria-label="Criterion 1 text"]')), 'Logging out clears the session.');
    await fill(await field(await insp(), 'Position x'), '420');
    await fill(await field(await insp(), 'Position y'), '180');
    await (await button(await insp(), 'Save to draft')).click();

    await new Select(await field(await insp(), 'Direction')).selectByValue('in');
    await new Select(await field(await insp(), 'Relation')).selectByValue('contains');
    await new Select(await field(await insp(), 'Other node')).selectByValue('settings');
    await (await button(await insp(), 'Add relation')).click();
    await driver.wait(async () => (await textOf(driver, By.css('[data-testid="doc-state"]'))) === 'Draft changes', 10000);

    const graphCounts = await driver.executeScript(
      "return {nodes: document.querySelectorAll('.react-flow__node').length, edges: document.querySelectorAll('.react-flow__edge').length, paths: document.querySelectorAll('.react-flow__edge-path').length};",
    );
    check('Graph renders two nodes and one edge', graphCounts.nodes === 2 && graphCounts.edges === 1 && graphCounts.paths >= 1, JSON.stringify(graphCounts));
    await shot(driver, '02-two-nodes-edge');

    // Real pointer drag of the Settings node (top-left area, uncovered by Logout).
    const settingsXBefore = Number(await (await field(await insp(), 'Position x')).getAttribute('value'));
    const rect = await driver.executeScript(
      "const r = document.querySelector('[data-testid=node-settings]').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height};",
    );
    const sx = Math.round(rect.x + 20), sy = Math.round(rect.y + 12);
    await driver.actions({ async: true }).move({ x: sx, y: sy }).press().move({ x: sx - 300, y: sy + 40, duration: 600 }).release().perform();
    await sleep(500);
    const settingsNode = await find(driver, By.css('[data-testid="node-settings"]'));
    await settingsNode.click();
    const settingsXAfter = Number(await (await field(await insp(), 'Position x')).getAttribute('value'));
    check('Pointer drag moves the node into the draft', Number.isFinite(settingsXAfter) && settingsXAfter !== settingsXBefore, `${settingsXBefore} -> ${settingsXAfter}`);

    await click(driver, By.xpath("//button[contains(normalize-space(.), 'View')]"));
    const view = await dialog(driver, 'Set view');
    await fill(await field(view, 'x'), '20');
    await fill(await field(view, 'y'), '30');
    await fill(await field(view, 'zoom (0.1–4)'), '1.2');
    await (await button(view, 'Apply view to draft')).click();
    await waitGone(driver, view);

    await click(driver, By.xpath("//button[normalize-space(.)='Review changes']"));
    const review = await dialog(driver, 'Review changes');
    await fill(await field(review, 'Your name (person applying)'), 'Native Firefox Tester');
    await fill(await field(review, 'Reason for this change'), 'Native Linux Firefox AT01/AT02');
    await shot(driver, '03-review-diff');
    await (await button(review, 'Apply')).click();
    await waitGone(driver, review);
    check('Apply commits the draft', (await textOf(driver, By.css('[data-testid="doc-state"]'))) === 'Applied — not yet exported');

    await click(driver, By.xpath("//button[normalize-space(.)='Download PROJECT.md']"));
    const file1 = await waitFile(DL1, 'PROJECT.md');
    const md1 = fs.readFileSync(file1, 'utf8');
    const data1 = JSON.parse(md1.split('```json\n')[1].split('\n```')[0]);
    check('Downloaded project ID and revision', data1.id === 'demo-project' && data1.revision === 1 && data1.history.length === 1, `id=${data1.id} revision=${data1.revision}`);
    check('Viewport persisted', JSON.stringify(data1.viewport) === JSON.stringify({ x: 20, y: 30, zoom: 1.2 }), JSON.stringify(data1.viewport));
    const logout = data1.nodes.find((n) => n.title === 'Logout');
    check('Logout fields persisted', logout && logout.scope === 'approved' && logout.position.x === 420 && logout.position.y === 180 && logout.criteria[0].text === 'Logging out clears the session.', JSON.stringify(logout && { scope: logout.scope, position: logout.position }));
    check('Contains relation persisted', data1.edges.length === 1 && data1.edges[0].type === 'contains' && data1.edges[0].source === 'settings' && data1.edges[0].target === logout.id, JSON.stringify(data1.edges));
    check('Drag position serialized as an integer', Number.isInteger(data1.nodes.find((n) => n.id === 'settings').position.x), String(data1.nodes.find((n) => n.id === 'settings').position.x));
    check('No transient UI state serialized', !/"selected"|"measured"|"dragging"/.test(md1));
    const res1 = await resources(driver);
    check('No runtime network requests (session 1)', res1.every((u) => /^(file|data|blob):/.test(u)), JSON.stringify(res1));
    await shot(driver, '04-applied');

    await driver.quit();
    driver = undefined;

    // ---------------- Session 2: fresh browser, import, verify, re-export ----------------
    driver = await makeDriver(DL2);
    await driver.get(APP_URL);
    await find(driver, By.css('h1'));
    const input = await driver.findElement(By.css('[data-testid="import-input"]'));
    await driver.executeScript(
      "arguments[0].hidden = false; Object.assign(arguments[0].style, {display:'block',position:'fixed',left:'10px',top:'10px',width:'240px',height:'30px',opacity:'1',zIndex:'99999'});",
      input,
    );
    await input.sendKeys(file1);
    await find(driver, By.xpath("//strong[normalize-space(.)='Demo project']"));
    await driver.wait(async () => (await textOf(driver, By.css('[data-testid="doc-state"]'))) === 'Matches imported file', 15000);
    await click(driver, By.xpath("//button[normalize-space(.)='Show list']"));
    const table = await find(driver, By.css('table[aria-label="Nodes"]'));
    check('Fresh session restores the nodes', (await table.findElements(By.css('tbody tr'))).length === 2, `${(await table.findElements(By.css('tbody tr'))).length} rows`);
    await find(driver, By.xpath("//table[@aria-label='Nodes']//button[normalize-space(.)='Logout']"));
    await shot(driver, '05-fresh-import-list');

    await click(driver, By.xpath("//button[normalize-space(.)='Download PROJECT.md']"));
    const file2 = await waitFile(DL2, 'PROJECT.md');
    const md2 = fs.readFileSync(file2, 'utf8');
    check('Re-export from a fresh session is byte-identical', md2 === md1, `${Buffer.byteLength(md1)} vs ${Buffer.byteLength(md2)} bytes`);
    const res2 = await resources(driver);
    check('No runtime network requests (session 2)', res2.every((u) => /^(file|data|blob):/.test(u)), JSON.stringify(res2));
    await shot(driver, '06-fresh-reexport');

    let consoleLogs = null;
    try {
      const logs = await driver.manage().logs().get('browser');
      consoleLogs = logs.map((l) => ({ level: l.level.name, message: l.message }));
      const severe = consoleLogs.filter((l) => l.level === 'SEVERE');
      check('No browser console errors', severe.length === 0, JSON.stringify(severe));
    } catch (e) {
      console.log(`INFO  browser console log API unavailable in Firefox/geckodriver: ${e.message.split('\n')[0]}`);
    }

    const report = {
      when: new Date().toISOString(),
      browser: { name: caps.getBrowserName(), version: caps.getBrowserVersion(), binary: '/usr/bin/firefox', driver: 'geckodriver 0.37.0' },
      platform: process.platform + ' ' + process.arch,
      app: APP_URL,
      htmlSha256: require('node:crypto').createHash('sha256').update(fs.readFileSync(APP)).digest('hex'),
      resources: { session1: res1, session2: res2 },
      consoleLogs,
      results,
    };
    fs.writeFileSync(path.join(EVIDENCE, 'native-firefox-report.json'), JSON.stringify(report, null, 2));
    console.log('\nALL NATIVE FIREFOX CHECKS PASSED');
  } finally {
    if (driver) {
      try { await driver.quit(); } catch (e) { console.error('quit:', e.message); }
    }
    gecko.kill('SIGTERM');
  }
})().catch((e) => {
  console.error('\nNATIVE FIREFOX TEST FAILED');
  console.error(e.stack || e);
  process.exitCode = 1;
});
