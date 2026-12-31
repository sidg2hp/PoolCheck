const { check, trial } = require('./browser.cjs');
const assert = require('node:assert/strict');

check(async page => {
  await trial(page);
  for (const [id, date, clock, offset, expected] of [
    ['pool','2028-01-01','00:15','+14:00','2027-12-31 10:15 UTC · Previous day in UTC'],
    ['receipt','2028-02-29','23:45','-14:00','2028-03-01 13:45 UTC · Next day in UTC'],
    ['pool','2028-03-11','12:00','-05:00','2028-03-11 17:00 UTC'],
    ['receipt','2028-03-12','12:00','-04:00','2028-03-12 16:00 UTC']
  ]) {
    for (const [key, value] of Object.entries({ date, clock, offset })) await page.fill('#' + id + '-' + key, value);
    assert.equal(await page.innerText('#' + id + ' [role=status]'), expected);
  }
  await page.selectOption('#repeat', 'no');
  await page.click('#compare');
  assert.match(await page.innerText('#comparison'), /\+1380 min/);
  await page.fill('#receipt-offset', '-');
  assert.equal(await page.textContent('#receipt [role=status]'), '');
  assert.equal(await page.textContent('#comparison'), '');
}).catch(e => { console.error(e); process.exitCode = 1; });
