// Run with playwright-core and CHROME_PATH pointing at a Chromium executable.
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const width of [320, 1100]) {
      const page = await browser.newPage({ viewport: { width, height: 950 }, offline: true });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('request', r => { if (!r.url().startsWith('file:')) errors.push(r.url()); });
      await page.goto(pathToFileURL('index.html').href);
      const text = () => page.locator('#result').innerText();
      const initial = await text();
      assert.match(initial, /Possible match/);
      await page.locator('#toggle').press('Enter');
      assert.match(await text(), /Ambiguous/);
      assert.ok(await page.locator('#second').isVisible());
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.locator('#toggle').press('Space');
      assert.equal(await text(), initial);
      assert.ok(await page.locator('#second').isHidden());
      const branches = page.locator('details');
      for (const [i, expected] of [/Wait for a payment record/, /wallet to sync/, /destination service/].entries()) {
        const branch = branches.nth(i);
        await branch.locator('summary').press('Enter');
        assert.match(await branch.innerText(), expected);
        assert.equal(await page.locator('details[open]').count(), 1);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      assert.deepEqual(errors, []);
      if (process.env.PREVIEW) await page.screenshot({ path: process.env.PREVIEW + width + '.png', fullPage: true });
      await page.close();
      console.log('Offline walkthrough passed at ' + width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
