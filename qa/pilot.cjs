// Synthetic stress case from the roadmap. No participant records.
const { check, trial } = require('./browser.cjs');
const assert = require('node:assert/strict');

check(async page => {
  const value = '731.000019';
  await trial(page, value);
  await page.fill('#pool-date', '2028-03-01');
  await page.fill('#pool-clock', '00:02');
  await page.fill('#pool-offset', '+01:00');
  for (let n = 1; n <= 10; n++) {
    if (n > 1) await page.click('#add');
    const prefix = n === 1 ? '#receipt-' : '#receipt-' + n + '-';
    const fields = {
      amount: [2, 10].includes(n) ? value : '731.000018',
      date: n === 10 ? '2028-03-01' : '2028-02-29',
      clock: n === 10 ? '04:35' : '23:01',
      offset: n === 10 ? '+05:30' : 'Z'
    };
    for (const [key, text] of Object.entries(fields)) await page.fill(prefix + key, text);
  }
  async function compare() {
    await page.selectOption('#repeat', 'no');
    await page.click('#compare');
  }
  await compare();
  assert.ok(await page.isDisabled('#add'));
  assert.match(await page.innerText('#comparison'), /Ambiguous.*Receipt 2\s+· -1 min.*Receipt 10\s+· \+3 min/s);
  await page.click('#receipt-2 .remove');
  assert.equal(await page.textContent('#comparison'), '');
  await compare();
  assert.match(await page.innerText('#comparison'), /Possible match.*Receipt 9 and.*\+3 min/s);
  await page.click('#reset');
  assert.equal(await page.locator('.receipt-row').count(), 1);
  assert.equal(await page.locator('.candidate, .flag, [data-outcome]').count(), 0);
  assert.ok(await page.locator('input, select').evaluateAll(fields => fields.every(f => !f.value)));
  assert.doesNotMatch(await page.textContent('main'), /731\.000019|2028-02-29/);
  await trial(page, '2.000001');
  console.log('Synthetic ten-receipt midnight, duplicate and reset scenario passed');
}, 360).catch(e => { console.error(e); process.exitCode = 1; });
