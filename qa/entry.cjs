const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

async function exercise(page, width) {
  const route = page.locator('#route');
  for (const [id, message] of Object.entries({
    exchange: /exchange deposit history/, converted: /converted asset/,
    ootle: /Ootle activity/, other: /Confirm the pool/
  })) {
    await route.selectOption(id);
    assert.match(await page.locator('#guidance').innerText(), message);
    assert.equal(await page.locator('input:visible').count(), 0);
  }
  await route.selectOption('direct');
  assert.match(await page.locator('#guidance').innerText(), /Supported route/);
  const answers = { paid: /paid record/, synced: /syncing/, precise: /fees and precision/ };
  const status = page.locator('#next');
  for (const id of Object.keys(answers)) await page.locator('#' + id).selectOption('yes');
  for (const [id, help] of Object.entries(answers)) {
    const field = page.locator('#' + id);
    for (const state of ['no', 'unknown', '']) {
      await field.selectOption(state);
      assert.match(await status.innerText(), help);
      assert.equal(await page.locator('input:visible').count(), 0);
    }
    await field.selectOption('yes');
    assert.match(await status.innerText(), /Ready for payment/);
  }
  await route.selectOption('exchange');
  assert.ok(await page.locator('#readiness').isHidden());
  await route.selectOption('direct');
  for (const id of Object.keys(answers)) {
    assert.equal(await page.locator('#' + id).inputValue(), '');
    await page.locator('#' + id).selectOption('yes');
  }
  const fill = async (prefix, values) => {
    for (const [key, value] of Object.entries(values)) {
      await page.locator('#' + prefix + '-' + key).fill(value);
    }
    await page.locator('#' + prefix + ' button:not(.remove)').click();
  };
  const payout = { amount: '23.567891', date: '2027-01-05', clock: '12:00', offset: 'Z' };
  await fill('pool', { amount: '0', date: '2027-02-29', clock: '25:00', offset: 'IST' });
  assert.equal(await page.locator('[aria-invalid=true]').count(), 4);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'pool-amount');
  await fill('pool', { ...payout, amount: '23.5678912' });
  assert.equal(await page.locator('[aria-invalid=true]').count(), 1);
  await fill('pool', { amount: payout.amount });
  assert.match(await page.locator('#pool [role=status]').innerText(), /2027-01-05 12:00 UTC/);
  assert.equal(await page.evaluate(() => pool.value.microXtm), 23567891n);
  await page.locator('#pool-clock').fill('13:10');
  assert.equal(await page.evaluate(() => pool.value), null);
  await page.locator('#paid').selectOption('unknown');
  assert.equal(await page.locator('#pool-date').inputValue(), '');
  await page.locator('#paid').selectOption('yes');
  await fill('pool', payout);
  const direction = page.locator('#direction');
  const incoming = { amount: '0.000015', date: '2027-01-06', clock: '01:10', offset: '+05:30' };
  const enterReceipt = async () => {
    await direction.selectOption('incoming');
    await fill('receipt', incoming);
  };
  for (const [type, hint] of Object.entries({
    pending: /Wait until/, outgoing: /left your wallet/, unknown: /Confirm that/
  })) {
    await enterReceipt();
    await direction.selectOption(type);
    assert.match(await page.locator('#reason').innerText(), hint);
    assert.ok(await page.locator('#receipt').isHidden());
    assert.equal(await page.locator('#receipt-amount').inputValue(), '');
    assert.equal(await page.evaluate(() => receipts.rows[0].editor.value), null);
    assert.equal(await page.locator('#pool-amount').inputValue(), payout.amount);
  }
  await enterReceipt();
  assert.match(await page.locator('#receipt [role=status]').innerText(), /2027-01-05 19:40 UTC/);
  assert.equal(await page.evaluate(() => receipts.rows[0].editor.value.microXtm), 15n);
  const result = page.locator('#comparison');
  const compare = async (repeat, expected) => {
    await page.locator('#repeat').selectOption(repeat);
    await page.locator('#compare').click();
    assert.match(await result.innerText(), expected);
  };
  await compare('no', /No match/);
  assert.match(await result.innerText(), /amounts differ.*fees/);
  await fill('receipt', { amount: payout.amount, date: '2027-01-06', clock: '17:31' });
  await compare('no', /No match/);
  assert.match(await result.innerText(), /amount agrees.*more than 24 hours.*UTC offsets/);
  assert.doesNotMatch(await result.innerText(), /lost|missing funds|failed payment/i);
  await fill('receipt', { date: '2027-01-04', clock: '17:29' });
  await compare('no', /more than 24 hours/);
  await fill('receipt', { clock: '17:30' });
  await compare('no', /Possible match/);
  await fill('receipt', { amount: payout.amount, clock: '17:35', date: payout.date });
  assert.equal(await result.textContent(), '');
  assert.equal(await page.locator('#repeat').inputValue(), '');
  await compare('', /More information/);
  await compare('unknown', /More information/);
  await compare('yes', /Ambiguous/);
  assert.match(await result.innerText(), /only one possibility/);
  assert.doesNotMatch(await result.innerText(), /Possible match/);
  assert.equal(await result.locator('.candidates button').innerText(), 'Receipt 1');
  await compare('no', /Possible match/);
  assert.match(await result.innerText(), /Receipt 1 .*23\.567891 XTM.*after.*\+5 min/);
  assert.match(await page.locator('#review').innerText(), /cannot verify the sender or prove/);
  await fill('receipt', { clock: '17:25' });
  await compare('no', /before.*-5 min/);
  await fill('receipt', { clock: '17:30' });
  await compare('no', /same minute.*0 min/);
  await fill('pool', { amount: '0.000001' });
  await fill('receipt', { amount: '0.000001' });
  await compare('no', /both show 0\.000001 XTM/);
  const huge = '999999999999999999.999999';
  await fill('pool', { amount: huge });
  await fill('receipt', { amount: huge });
  await compare('no', /Possible match/);
  assert.ok((await result.innerText()).includes(huge));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await fill('pool', payout);
  await direction.selectOption('pending');
  assert.equal(await result.textContent(), '');
  assert.ok(await page.locator('#review').isHidden());
  await enterReceipt();
  await compare('no', /No match/);
  assert.equal(await page.locator('form').count(), 0);
  await page.locator('#receipt-clock').press('Enter');
  assert.equal(page.url(), pathToFileURL('entry.html').href);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]), [0, 0, '']);
  if (process.env.PREVIEW) await page.screenshot({ path: process.env.PREVIEW + 'entry' + width + '.png', fullPage: true });

  async function assertCleared() {
    assert.equal(await page.locator('#route').inputValue(), '');
    assert.ok(await page.locator('#records').isHidden());
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('input, select')].every(el => !el.value)));
    assert.deepEqual(await page.evaluate(() => [pool.value, receipts.rows[0].editor.value]), [null, null]);
    assert.equal(await page.locator('#records [role=status]').allTextContents().then(parts => parts.join('')), '');
  }
  async function restart() {
    await route.selectOption('direct');
    for (const id of Object.keys(answers)) await page.locator('#' + id).selectOption('yes');
    await fill('pool', payout);
    await enterReceipt();
  }
  await page.locator('#reset').click();
  await assertCleared();
  await restart();
  await compare('no', /No match/);
  await page.reload();
  await assertCleared();
  await restart();
  await page.locator('header a').click();
  await page.waitForURL('**/index.html');
  await page.goBack();
  await assertCleared();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const width of [320, 1100]) {
      const page = await browser.newPage({ viewport: { width, height: 950 }, offline: true });
      page.setDefaultTimeout(3000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', msg => errors.push(msg.type() + ' logged to console'));
      page.on('request', r => { if (!r.url().startsWith('file:')) errors.push(r.url()); });
      await page.goto(pathToFileURL('index.html').href);
      await page.locator('header a').click();
      await page.waitForURL('**/entry.html', { waitUntil: 'load' });
      assert.deepEqual(errors, []);
      await exercise(page, width);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      await page.close();
      console.log('Private entry passed at ' + width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
