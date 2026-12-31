const assert = require('node:assert/strict');
const { check, trial } = require('./browser.cjs');

check(async page => {
  async function guidance(selector, expected) {
    assert.match(await page.innerText(selector), expected);
    assert.doesNotMatch(await page.innerText('main'), /re-?send|send again|repeat the (payment|transfer)/i);
  }
  await trial(page);
  await guidance('#comparison', /original histories/);
  await page.selectOption('#repeat', 'yes');
  await page.click('#compare');
  await guidance('#comparison', /Keep all candidates/);
  await page.fill('#receipt-amount', '8');
  await page.selectOption('#repeat', 'no');
  await page.click('#compare');
  await guidance('#comparison', /ask pool support/);
  await page.selectOption('#synced', 'no');
  await guidance('#next', /reopen incoming transfers/);
  assert.equal(await page.textContent('#comparison'), '');
  await trial(page);
  await page.click('#add');
  for (const key of ['amount', 'date', 'clock', 'offset']) {
    await page.fill('#receipt-2-' + key, await page.inputValue('#receipt-' + key));
  }
  await page.selectOption('#repeat', 'no');
  await page.click('#compare');
  assert.equal(await page.locator('.candidate').count(), 2);
  await page.click('#another');
  assert.equal(await page.inputValue('#route'), 'direct');
  assert.ok(await page.locator('#paid:focus').count());
  assert.ok(await page.locator('input, select:not(#route)').evaluateAll(fields => fields.every(f => !f.value)));
  assert.equal(await page.locator('.receipt-row').count(), 1);
  for (const id of ['message', 'errors', 'comparison']) assert.equal(await page.textContent('#' + id), '');
  await trial(page, '5.123456');
  assert.doesNotMatch(await page.innerText('main'), /12\.345678/);
}).catch(error => { console.error(error); process.exitCode = 1; });
