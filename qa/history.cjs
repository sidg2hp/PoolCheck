const engines = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { trial } = require('./browser.cjs');

async function exercise(name) {
  const browser = await engines[name].launch(name === 'chromium' ? { executablePath: process.env.CHROME_PATH } : {});
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    async function blank() {
      await page.waitForSelector('main:not([hidden]) #route:enabled');
      assert.ok(await page.locator('input,select').evaluateAll(fields => fields.every(f => !f.value)));
      assert.equal(await page.textContent('#comparison'), '');
      assert.ok(await page.isHidden('#records'));
    }
    await page.goto(pathToFileURL('index.html').href);
    await page.goto(pathToFileURL('entry.html').href);
    await trial(page);
    await page.goBack();
    await page.goForward();
    await blank();
    await trial(page);
    await page.reload();
    await blank();
    await trial(page);
    await page.goto(pathToFileURL('release.html').href);
    await page.goBack();
    await blank();
    await trial(page);
    // Force the persisted path even if automation disables the back-forward cache.
    assert.ok(await page.evaluate(() => {
      dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
      dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      document.querySelector('#pool-amount').value = '991.99';
      return document.querySelector('main').hidden;
    }));
    await blank();
    assert.deepEqual(errors, []);
    console.log(name, 'history and restored inputs passed');
  } finally { await browser.close(); }
}

Promise.all(['chromium', 'firefox', 'webkit'].map(exercise))
  .catch(e => { console.error(e); process.exitCode = 1; });
