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
  await fill('receipt-3', '13.218965');
  assert.match(await compare(), /Possible match/);
  for (const [id, value] of [['pool-clock', '12:01'], ['receipt-3-offset', '+01:00']]) {
    await el('#' + id).fill(value);
    assert.ok(await el('#changed').isVisible());
    assert.equal(await result.textContent(), '');
    assert.equal(await el('#repeat').inputValue(), '');
    assert.match(await compare(), /Possible match/);
    assert.ok(await el('#changed').isHidden());
  }
  await el('#repeat').selectOption('yes');
  assert.equal(await result.textContent(), '');
  await el('#compare').click();
  assert.match(await result.innerText(), /Ambiguous/);
  await el('#add').click();
  assert.equal(await result.textContent(), '');
  await el('#receipt-5 .remove').click();
  await compare();
  await el('#synced').selectOption('no');
  assert.equal(await result.textContent(), '');
  assert.ok(await el('#changed').isHidden());
  await start();
  await fill('pool', '1');
  await fill('receipt', '1');
  await compare();
  await el('#route').selectOption('exchange');
  assert.equal(await result.textContent(), '');
  assert.equal(await el('#pool-amount').inputValue(), '');
  await start();
  await fill('pool', '0');
  await fill('receipt', '8.5');
  await el('#add').click();
  await fill('receipt-2', '1.1', '25:00');
  await el('#receipt-2-offset').fill('XYZ');
  await compare();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'pool-amount');
  assert.equal(await el('#errors a').count(), 3);
  await el('#errors a').last().click();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'receipt-2-offset');
  await el('#receipt-2-offset').fill('Z');
  assert.equal(await el('#errors a').count(), 2);
  await el('#pool-amount').fill('8.5');
  await compare();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'receipt-2-clock');
  await el('#receipt-2-clock').fill('11:00');
  assert.ok(await el('#errors').isHidden());
  assert.equal(await el('#receipt-amount').inputValue(), '8.5');
  assert.match(await compare(), /Possible match/);
  await el('#receipt-clock').fill('14:00');
  await el('#add').click();
  await fill('receipt-3', '8.50', '11:59');
  assert.match(await compare(), /Ambiguous/);
  assert.deepEqual(await el('.candidate').evaluateAll(nodes => nodes.map(n => n.id)), ['receipt', 'receipt-3']);
  assert.deepEqual(await el('.candidates li').allTextContents(), ['Receipt 1 · +120 min', 'Receipt 3 · -1 min']);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await el('.candidates button').last().click();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'receipt-3-amount');
  await el('#receipt-3-amount').fill('12');
  assert.equal(await el('.candidate, .flag, .candidates').count(), 0);
  assert.match(await compare('yes'), /only one possibility/);
  assert.equal(await el('.candidate').count(), 1);
  await el('#demo').click();
  await page.waitForURL('**/index.html');
  assert.equal(await el('input').count(), 0);
  await el('#toggle').click();
  assert.match(await el('#result').innerText(), /Ambiguous/);
  await el('header a').click();
  await page.waitForURL('**/entry.html');
  assert.equal(await el('#route').inputValue(), '');
  assert.equal(await rows.count(), 1);
  await start();
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('input')].every(i => i.value === '')));
  assert.equal(await compare(), '');
  assert.equal(await el('#errors a').count(), 8);
  await page.goBack();
  assert.ok(await el('#second').isHidden());
  await page.goForward();
  assert.equal(await el('#route').inputValue(), '');
  assert.equal(await el('#errors a').count(), 0);
  assert.equal(await result.textContent(), '');
  const message = el('#message');
  await el('#route').selectOption('converted');
  assert.match(await message.innerText(), /Which service/);
  await start();
  assert.ok(await el('#support').isHidden());
  await fill('pool', '54.343219');
  await fill('receipt', '54.343219', '12:02');
  for (const [answer, expected] of [['unknown', /repeated payments/], ['yes', /distinguish/], ['no', /confirm its source/]]) {
    await compare(answer);
    assert.match(await message.innerText(), expected);
    assert.doesNotMatch(await message.innerText(), /[0-9]|XTM|UTC|receipt-/);
  }
  await el('#receipt-amount').fill('1');
  assert.equal(await message.textContent(), '');
  await compare();
  assert.match(await message.innerText(), /after fees/);
  const copy = el('#copy');
  const feedback = el('#copy-status');
  assert.deepEqual(await page.evaluate(() => window.writes), []);
  await copy.click();
  assert.equal(await feedback.innerText(), 'Question copied.');
  assert.deepEqual(await page.evaluate(() => window.writes), [await message.textContent()]);
  await page.evaluate(() => { window.mode = 'denied'; });
  await copy.press('Enter');
  assert.match(await feedback.innerText(), /manually/);
  assert.equal(await page.evaluate(() => getSelection().toString()), await message.textContent());
  await page.evaluate(() => { window.mode = 'slow'; });
  await copy.click();
  assert.ok(await copy.isDisabled());
  await el('#repeat').selectOption('unknown');
  await page.evaluate(() => window.finishWrite());
  assert.equal(await feedback.textContent(), '');
  assert.ok(await el('#support').isHidden());
  await compare();
  await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined }); });
  await copy.click();
  assert.match(await feedback.innerText(), /unavailable/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]), [0, 0, '']);
  await el('#reset').click();
  assert.equal(await message.textContent(), '');
  assert.equal(await feedback.textContent(), '');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    await Promise.all([320, 1100].map(async width => {
      const page = await browser.newPage({ viewport: { width, height: 920 }, offline: true });
      page.setDefaultTimeout(5000);
      // Simulate permissions without touching the tester's system clipboard.
      await page.addInitScript(() => {
        window.writes = [];
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: {
            readText() { console.error('Unexpected clipboard read'); },
            async writeText(text) {
              if (window.mode === 'denied') throw new Error('Denied');
              if (window.mode === 'slow') await new Promise(resolve => { window.finishWrite = resolve; });
              window.writes.push(text);
            }
          }
        });
      });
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
