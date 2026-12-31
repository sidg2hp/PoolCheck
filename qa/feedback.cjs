const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { check } = require('./browser.cjs');

check(async page => {
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  assert.equal(await page.inputValue('#visit'), '');
  for (const reason of ['New payout', 'Follow-up on an earlier payout', 'First visit']) {
    await page.selectOption('#visit', reason);
    assert.equal(await page.textContent('#reply'), 'PoolCheck visit · ' + reason);
  }
  await page.click('#discard');
  assert.equal(await page.textContent('#reply'), '');
  await page.selectOption('#visit', 'First visit');
  assert.deepEqual(requests, []);
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
  await page.reload();
  assert.equal(await page.inputValue('#visit'), '');
  assert.equal(await page.textContent('#reply'), '');
}, 320, pathToFileURL('feedback.html').href).catch(e => { console.error(e); process.exitCode = 1; });
