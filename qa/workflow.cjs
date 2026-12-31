const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

async function run(page) {
  const el = selector => page.locator(selector);
  const rows = el('.receipt-row');
  async function start() {
    await el('#route').selectOption('direct');
    for (const id of ['paid', 'precise', 'synced']) await el('#' + id).selectOption('yes');
    await el('#direction').selectOption('incoming');
  }
  await start();
  for (let n = 2; n <= 10; n++) {
    await el('#add').click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'receipt-' + n + '-amount');
    assert.equal(await page.getByRole('group', { name: 'Receipt ' + n, exact: true }).count(), 1);
  }
  assert.equal(await rows.count(), 10);
  assert.ok(await el('#add').isDisabled());
  assert.ok(await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map(node => node.id);
    return new Set(ids).size === ids.length;
  }));
  await el('#reset').click();
  assert.equal(await rows.count(), 1);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    await Promise.all([320, 1100].map(async width => {
      const page = await browser.newPage({ viewport: { width, height: 920 }, offline: true });
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => errors.push(message.type()));
      page.on('request', request => { if (!request.url().startsWith('file:')) errors.push(request.url()); });
      await page.goto(pathToFileURL('entry.html').href);
      await run(page);
      assert.deepEqual(errors, []);
      console.log('Workflow passed at ' + width);
    }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
