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
}).catch(error => { console.error(error); process.exitCode = 1; });
