const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

async function exercise(page) {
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
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const width of [320, 1100]) {
      const page = await browser.newPage({ viewport: { width, height: 950 }, offline: true });
      page.setDefaultTimeout(3000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('request', r => { if (!r.url().startsWith('file:')) errors.push(r.url()); });
      await page.goto(pathToFileURL('index.html').href);
      await page.locator('header a').click();
      await exercise(page);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.deepEqual(errors, []);
      await page.close();
      console.log('Private entry passed at ' + width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
