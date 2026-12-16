'use strict';
/*
 * Headless Chrome check of index.html over file:// via the DevTools protocol.
 * Node stdlib only (Node >= 22 for global WebSocket).
 *
 * Usage:  node tests/browser-check.js [screenshotDir]
 * Exports runBrowserCheck({ screenshotDir }) for tests/smoke.test.js.
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const INDEX = path.resolve(__dirname, '..', 'index.html');
const CANDIDATES = [
  process.env.CHROME_BIN, 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);

function findChrome() {
  const dirs = (process.env.PATH || '').split(path.delimiter);
  for (const c of CANDIDATES) {
    if (path.isAbsolute(c)) { if (fs.existsSync(c)) return c; continue; }
    for (const d of dirs) { const p = path.join(d, c); if (fs.existsSync(p)) return p; }
  }
  return null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForFile(file, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fs.existsSync(file)) {
      const txt = fs.readFileSync(file, 'utf8');
      if (txt.includes('\n')) return txt;
    }
    await sleep(100);
  }
  throw new Error('Chrome did not expose a DevTools port');
}

function cdpClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    } else if (msg.method) {
      listeners.forEach((fn) => fn(msg));
    }
  });
  return {
    ready: new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); }),
    send(method, params = {}) {
      const msgId = ++id;
      ws.send(JSON.stringify({ id: msgId, method, params }));
      return new Promise((resolve, reject) => pending.set(msgId, { resolve, reject }));
    },
    on(fn) { listeners.push(fn); },
    close() { ws.close(); }
  };
}

async function runBrowserCheck({ screenshotDir } = {}) {
  const chrome = findChrome();
  if (!chrome) return { skipped: 'Chrome/Chromium not found' };
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'seasonmeals-chrome-'));
  const proc = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=390,844', 'about:blank'
  ], { stdio: 'ignore' });

  const errors = [];
  const consoleLines = [];
  let client;
  try {
    const portFile = await waitForFile(path.join(profile, 'DevToolsActivePort'), 15000);
    const port = portFile.split('\n')[0].trim();
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = targets.find((t) => t.type === 'page');
    client = cdpClient(page.webSocketDebuggerUrl);
    await client.ready;

    client.on((m) => {
      if (m.method === 'Runtime.exceptionThrown') {
        const d = m.params.exceptionDetails;
        errors.push('exception: ' + ((d.exception && d.exception.description) || d.text));
      } else if (m.method === 'Runtime.consoleAPICalled') {
        const text = m.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
        consoleLines.push(m.params.type + ': ' + text);
        if (m.params.type === 'error' || m.params.type === 'assert') errors.push('console.' + m.params.type + ': ' + text);
      } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
        errors.push('log: ' + m.params.entry.text + (m.params.entry.url ? ' (' + m.params.entry.url + ')' : ''));
      }
    });

    await client.send('Runtime.enable');
    await client.send('Log.enable');
    await client.send('Page.enable');
    await client.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await client.send('Page.navigate', { url: pathToFileURL(INDEX).href });

    const evaluate = async (expr) => (await client.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result.value;

    const end = Date.now() + 15000;
    let rendered = false;
    while (Date.now() < end) {
      rendered = await evaluate(`document.querySelectorAll('#planList .day-card').length >= 3`);
      if (rendered) break;
      await sleep(150);
    }

    const info = await evaluate(`(() => {
      const checkOverflow = (tabId) => {
        document.getElementById(tabId).click();
        return document.documentElement.scrollWidth > window.innerWidth;
      };
      const overflow = {
        plan: checkOverflow('tabPlan'),
        groceries: checkOverflow('tabGroceries'),
        season: checkOverflow('tabSeason'),
        recipes: checkOverflow('tabRecipes')
      };
      document.getElementById('tabPlan').click();
      return {
        title: document.title,
        month: document.getElementById('monthSelect').value,
        dayCards: document.querySelectorAll('#planList .day-card').length,
        groceryCount: parseInt(document.getElementById('groceryTabBadge').textContent, 10),
        manifestLinkedOverFile: !!document.querySelector('link[rel="manifest"]'),
        overflow
      };
    })()`);

    const interaction = await evaluate(`(() => {
      const app = window.SeasonalMealsApp;
      const beforeIds = app.state.plan.slots.map((s) => s.mealId);

      // 1. Lock day 0, then click Generate Week -> day 0 must stay locked with same meal
      document.querySelector('.day-card[data-day="0"] [data-action="lock"]').click();
      const lockedMealId = app.state.plan.slots[0].mealId;
      document.getElementById('generateBtn').click();
      const afterGenIds = app.state.plan.slots.map((s) => s.mealId);
      const lockPreserved = afterGenIds[0] === lockedMealId && app.state.plan.slots[0].locked === true;

      // 2. Swap day 1 -> meal changes cleanly
      const day1Before = app.state.plan.slots[1].mealId;
      document.querySelector('.day-card[data-day="1"] [data-action="swap"]').click();
      const day1After = app.state.plan.slots[1].mealId;
      const swapChanged = day1After !== day1Before;

      // 3. Open and close recipe sheet
      document.querySelector('.day-card[data-day="0"] [data-action="view-recipe"]').click();
      const sheetOpened = !document.getElementById('recipeSheet').hidden && document.querySelectorAll('#sheetBody .ing-list li').length > 0;
      document.getElementById('sheetClose').click();

      // 4. Switch to Groceries, check off first item, add custom extra, copy list, clear checked
      document.getElementById('tabGroceries').click();
      const aisleCount = document.querySelectorAll('#groceryGroups .aisle-card').length;
      const firstCb = document.querySelector('#groceryGroups input[type="checkbox"]');
      firstCb.click();
      const checkedAfterClick = document.querySelectorAll('#groceryGroups .grocery-item.is-checked').length;

      const extraInput = document.getElementById('extraInput');
      extraInput.value = 'Coffee';
      document.getElementById('extraForm').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      const hasExtraCoffee = document.getElementById('groceryGroups').innerText.includes('Coffee');

      document.getElementById('copyListBtn').click();
      const copiedText = app.state.lastCopiedText || '';
      const copyOk = copiedText.includes('Belgian Seasonal Grocery List') && copiedText.includes('Coffee');

      document.getElementById('clearCheckedBtn').click();
      const checkedAfterClear = document.querySelectorAll('#groceryGroups .grocery-item.is-checked').length;

      // Return to Plan tab
      document.getElementById('tabPlan').click();

      return {
        beforeCount: beforeIds.length,
        lockPreserved,
        swapChanged,
        sheetOpened,
        aisleCount,
        checkedAfterClick,
        hasExtraCoffee,
        copyOk,
        checkedAfterClear
      };
    })()`);

    const shots = [];
    if (screenshotDir) {
      fs.mkdirSync(screenshotDir, { recursive: true });
      const shoot = async (name, w, h, mobile) => {
        await client.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });
        await sleep(250);
        const { data } = await client.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
        const file = path.join(screenshotDir, name);
        fs.writeFileSync(file, Buffer.from(data, 'base64'));
        shots.push(file);
      };
      await shoot('mobile-plan.png', 390, 844, true);
      await evaluate(`document.getElementById('tabGroceries').click(); true`);
      await shoot('mobile-groceries.png', 390, 844, true);
      await evaluate(`document.getElementById('tabSeason').click(); true`);
      await shoot('mobile-season.png', 390, 844, true);
      await evaluate(`document.getElementById('tabPlan').click(); true`);
      await shoot('desktop-plan.png', 1280, 900, false);
    }

    await sleep(250);
    return { rendered, info, interaction, errors, console: consoleLines, screenshots: shots };
  } finally {
    if (client) client.close();
    proc.kill('SIGKILL');
    await sleep(200);
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

module.exports = { runBrowserCheck, findChrome };

if (require.main === module) {
  runBrowserCheck({ screenshotDir: process.argv[2] }).then((r) => {
    console.log(JSON.stringify(r, null, 2));
    process.exit(r.errors && r.errors.length ? 1 : 0);
  }, (e) => { console.error(e); process.exit(1); });
}
