'use strict';
/*
 * Headless Chrome smoke test over file://.
 * Skips gracefully when Chrome is unavailable or SKIP_LIVE=1 is set.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { runBrowserCheck, findChrome } = require('./browser-check.js');

const skipLive = process.env.SKIP_LIVE ? 'SKIP_LIVE set' : false;

test('BROWSER: headless Chrome loads index.html via file:// cleanly at 390px and passes interactions',
  { skip: skipLive || (!findChrome() && 'Chrome not installed'), timeout: 60000 }, async (t) => {
    const r = await runBrowserCheck({ screenshotDir: process.env.SCREENSHOT_DIR });
    t.diagnostic('info: ' + JSON.stringify(r.info));
    t.diagnostic('interaction: ' + JSON.stringify(r.interaction));
    if (r.screenshots.length) t.diagnostic('screenshots: ' + r.screenshots.join(', '));

    assert.deepEqual(r.errors, [], 'zero console/runtime/log errors');
    assert.equal(r.rendered, true, 'app rendered');
    assert.equal(r.info.manifestLinkedOverFile, false, 'manifest not linked over file://');
    assert.equal(r.info.dayCards, 5, 'default 5-day plan rendered');
    assert.ok(r.info.groceryCount > 5, 'grocery list populated');
    assert.deepEqual(r.info.overflow, {
      plan: false,
      groceries: false,
      season: false,
      recipes: false
    }, 'zero horizontal overflow at 390px across all tabs');

    assert.equal(r.interaction.lockPreserved, true, 'locked day preserved across Generate Week');
    assert.equal(r.interaction.swapChanged, true, 'Swap changes day meal');
    assert.equal(r.interaction.sheetOpened, true, 'Recipe sheet opens with scaled ingredients');
    assert.ok(r.interaction.aisleCount >= 4, 'supermarket aisles rendered');
    assert.equal(r.interaction.checkedAfterClick, 1, 'grocery check-off works');
    assert.equal(r.interaction.hasExtraCoffee, true, 'custom extra added to grocery list');
    assert.equal(r.interaction.copyOk, true, 'Copy list builds plain-text grocery list');
    assert.equal(r.interaction.checkedAfterClear, 0, 'Clear checked resets ticks');
  });
