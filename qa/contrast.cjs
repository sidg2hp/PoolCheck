const assert = require('node:assert/strict');
const { check, trial } = require('./browser.cjs');

check(async page => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await trial(page);
  const result = page.locator('#comparison');
  assert.equal(await result.evaluate(n => getComputedStyle(n).outlineStyle), 'solid');
  await page.selectOption('#repeat', 'yes');
  await page.click('#compare');
  assert.match(await result.innerText(), /Ambiguous/);
  assert.equal(await page.innerText('.flag'), 'Candidate');
  assert.equal(await result.evaluate(n => getComputedStyle(n).outlineStyle), 'double');
  await page.keyboard.press('Tab');
  assert.ok(await page.locator('.candidates button:focus-visible').evaluate(n => {
    const style = getComputedStyle(n);
    return parseFloat(style.outlineWidth) >= 3 && style.outlineStyle === 'solid' &&
      style.transitionDuration === '0s' && style.animationName === 'none';
  }));
  assert.ok(await page.evaluate(() => matchMedia('(forced-colors: active)').matches &&
    matchMedia('(prefers-reduced-motion: reduce)').matches && document.documentElement.scrollWidth <= innerWidth));
  await page.fill('#receipt-clock', '10:00');
  assert.equal(await result.getAttribute('data-outcome'), null);
}, 320).catch(e => { console.error(e); process.exitCode = 1; });
