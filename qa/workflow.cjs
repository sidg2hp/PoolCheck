const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

async function run(page) {
  const el = selector => page.locator(selector);
  const rows = el('.receipt-row');
  const result = el('#comparison');
  async function fill(id, amount, clock = '12:00') {
    const fields = { amount, date: '2027-01-05', clock, offset: 'Z' };
    for (const [key, value] of Object.entries(fields)) await el('#' + id + '-' + key).fill(value);
  }
  async function compare(answer = 'no') {
    await el('#repeat').selectOption(answer);
    await el('#compare').click();
    return result.innerText();
  }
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
  await start();
  await fill('pool', '13.218965');
  await fill('receipt', '1');
  await el('#add').click();
  await fill('receipt-2', '13.218965');
  await el('#add').click();
  await fill('receipt-3', '3');
  assert.match(await compare(), /Receipt 2 and/);
  await el('#receipt-2 .remove').click();
  assert.equal(await result.textContent(), '');
  assert.equal(await el('#receipt-amount').inputValue(), '1');
  assert.equal(await el('#receipt-3-amount').inputValue(), '3');
  assert.equal(await el('#receipt-3 h3').innerText(), 'Receipt 2');
  assert.match(await compare(), /No match/);
  await el('#receipt .remove').click();
  assert.equal(await rows.count(), 1);
  assert.ok(await el('.remove').isHidden());
  await el('#add').click();
  assert.ok(await el('#receipt-4').isVisible());
  await el('#receipt-4 .remove').click();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'receipt-3-amount');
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
