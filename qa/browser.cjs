const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

async function check(test, width = 1100, url = pathToFileURL('entry.html').href) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage({ viewport: { width, height: 950 }, offline: url.startsWith('file:') });
    const errors = [];
    page.setDefaultTimeout(6000);
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    await test(page);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}

async function trial(page, amount = '12.345678') {
  for (const [id, answer] of Object.entries({ route: 'direct', paid: 'yes', synced: 'yes', precise: 'yes', direction: 'incoming' })) {
    await page.selectOption('#' + id, answer);
  }
  for (const prefix of ['pool', 'receipt']) {
    const fields = { amount, date: '2027-01-05', clock: prefix === 'pool' ? '12:00' : '12:05', offset: 'Z' };
    for (const [key, value] of Object.entries(fields)) await page.fill('#' + prefix + '-' + key, value);
  }
  await page.selectOption('#repeat', 'no');
  await page.click('#compare');
  assert.match(await page.innerText('#comparison'), /Possible match.*\+5 min/s);
}
module.exports = { check, trial };
