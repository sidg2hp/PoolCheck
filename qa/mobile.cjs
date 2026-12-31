const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const { trial } = require('./browser.cjs');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const native of [true, false]) {
      const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 800 } });
      if (!native) await page.addInitScript(() => {
        const proto = HTMLInputElement.prototype;
        const prop = Object.getOwnPropertyDescriptor(proto, 'type');
        Object.defineProperty(proto, 'type', { ...prop, set(v) { prop.set.call(this, v === 'date' ? 'text' : v); } });
      });
      await page.goto(pathToFileURL('entry.html').href);
      await trial(page);
      for (const id of ['pool', 'receipt']) {
        const field = page.locator('#' + id + '-date');
        assert.equal(await field.evaluate(f => f.type), native ? 'date' : 'text');
        await field.fill('');
        if (!native) {
          assert.equal(await field.evaluate(f => f.inputMode), 'numeric');
          assert.match(await field.evaluate(f => f.labels[0].textContent), /YYYYMMDD/);
          await field.pressSequentially('202802');
        }
        await page.click('#compare');
        assert.equal(await field.getAttribute('aria-invalid'), 'true');
        if (native) await field.fill('2028-02-29');
        else await field.pressSequentially('29');
        assert.equal(await field.inputValue(), '2028-02-29');
      }
      await page.selectOption('#repeat', 'no');
      await page.click('#compare');
      assert.match(await page.innerText('#comparison'), /Possible match/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.close();
    }
    console.log('Mobile native date and numeric fallback passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
