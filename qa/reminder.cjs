const { check } = require('./browser.cjs');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const fs = require('node:fs');

check(async page => {
  const downloads = [];
  page.on('download', item => downloads.push(item));
  await page.fill('#day', '2000-01-01');
  assert.ok(await page.isDisabled('#save'));
  await page.fill('#day', '2099-12-31');
  assert.match(await page.innerText('#preview'), /Review payment history · 2099-12-31/);
  await page.click('#cancel');
  assert.equal(await page.inputValue('#day'), '');
  assert.ok(await page.isDisabled('#save'));
  await page.fill('#day', '2099-12-31');
  assert.equal(downloads.length, 0);
  const next = page.waitForEvent('download');
  await page.click('#save');
  const item = await next;
  assert.equal(item.suggestedFilename(), 'review.ics');
  const body = fs.readFileSync(await item.path(), 'utf8');
  assert.match(body, /DATE:20991231\r\nDTEND;VALUE=DATE:21000101\r\nSUMMARY:Review payment history/);
  await page.evaluate(() => { URL.createObjectURL = () => { throw new Error(); }; });
  await page.click('#save');
  assert.match(await page.innerText('#notice'), /manually/);
  assert.equal(downloads.length, 1);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}, 320, pathToFileURL('reminder.html').href).catch(e => { console.error(e); process.exitCode = 1; });
