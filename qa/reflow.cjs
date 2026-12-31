const { check, trial } = require('./browser.cjs');
const assert = require('node:assert/strict');

check(async page => {
  async function fit() {
    const sizes = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(sizes[0] <= sizes[1], 'Page overflow at ' + sizes);
  }
  for (const zoom of [1, 2]) {
    await page.evaluate(scale => { document.documentElement.style.zoom = scale; }, zoom);
    await trial(page, '999999999999999999.999999');
    await fit();
    await page.click('#add');
    await page.click('#compare');
    assert.equal(await page.locator('#errors a').count(), 4);
    await fit();
    await page.click('#reset');
    await page.click('#demo');
    await page.waitForURL('**/index.html');
    await page.evaluate(scale => { document.documentElement.style.zoom = scale; }, zoom);
    await page.click('#toggle');
    await fit();
    await page.click('header a');
    await page.waitForURL('**/entry.html');
  }
  console.log('320px reflow passed at 100% and 200% CSS zoom');
}, 320).catch(e => { console.error(e); process.exitCode = 1; });
