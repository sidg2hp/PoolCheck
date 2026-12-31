const assert = require('node:assert/strict');
const { check, trial } = require('./browser.cjs');

check(async page => {
  await trial(page);
  await page.dblclick('#add');
  assert.equal(await page.locator('.receipt-row').count(), 2);
  assert.equal(await page.textContent('#comparison'), '');
  await page.click('#add');
  await page.evaluate(() => {
    const [first, second] = document.querySelectorAll('#receipt-2 .remove, #receipt-3 .remove');
    first.click();
    first.click();
    second.click();
    document.querySelector('#receipt-amount').value = '1';
    document.querySelector('#receipt-amount').dispatchEvent(new Event('input', { bubbles: true }));
    window.results = [];
    const target = document.querySelector('#comparison');
    new MutationObserver(records => {
      for (const record of records) if (record.addedNodes.length) window.results.push(target.innerText);
    }).observe(target, { childList: true });
  });
  assert.equal(await page.locator('.receipt-row').count(), 1);
  await page.selectOption('#repeat', 'no');
  await page.dblclick('#compare');
  assert.equal(await page.evaluate(() => results.length), 1);
  assert.match(await page.innerText('#comparison'), /No match/);
  await page.fill('#receipt-amount', '12.345678');
  await page.selectOption('#repeat', 'no');
  await page.click('#compare');
  assert.match(await page.innerText('#comparison'), /Possible match/);
  assert.equal(await page.evaluate(() => results.length), 2);
  assert.equal(await page.locator('#comparison h2').count(), 1);
}).catch(e => { console.error(e); process.exitCode = 1; });
