const { check } = require('./browser.cjs');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const url = pathToFileURL('index.html').href;
check(async page => {
  for (const [hash, title] of [['sample','Possible match'], ['duplicate','Ambiguous'], ['unsynced','Wait for sync']]) {
    await page.goto(url + '#' + hash);
    await page.waitForSelector('a[aria-current=true][href="#' + hash + '"]');
    assert.equal(await page.innerText('#result h2'), title);
    assert.equal(await page.isHidden('#received'), hash === 'unsynced');
  }
  for (const bad of ['#duplicate&amount=1234', '?amount=1234#sample', '#other']) {
    await page.goto(url + bad);
    await page.waitForSelector('#invalid');
    assert.ok(await page.isHidden('.paper'));
    assert.doesNotMatch(await page.innerText('body'), /1234/);
  }
}, 360, url).catch(e => { console.error(e); process.exitCode = 1; });
