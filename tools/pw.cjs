// Shared helper for the test tools: find Playwright + Chromium and open the game in a headless page.
// Playwright is not a dependency of the game. It is used from a global install if one exists.
const path = require('path');
const fs = require('fs');

function loadPlaywright() {
  for (const p of ['playwright', '/opt/node-tools/node_modules/playwright']) {
    try { return require(p); } catch (e) { /* try next */ }
  }
  throw new Error('Playwright not found. Install it with: npm i -g playwright  (do not run "playwright install" if browsers are preinstalled)');
}

async function openGame({ viewport } = {}) {
  const { chromium } = loadPlaywright();
  const exe = ['/opt/pw-browsers/chromium'].find(p => fs.existsSync(p));
  const browser = await chromium.launch(exe ? { executablePath: exe } : {});
  const page = await browser.newPage(viewport ? { viewport } : {});
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  await page.waitForTimeout(300);
  return { browser, page, errors };
}

module.exports = { openGame };
