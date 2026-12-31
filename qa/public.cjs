// Signed-out smoke check of the public Pages deployment. Synthetic data only.
const assert = require('node:assert/strict');
const { check, trial } = require('./browser.cjs');
const site = 'https://sidg2hp.github.io/PoolCheck/';

check(async page => {
  await page.click('a[href="#unsynced"]');
  assert.match(await page.innerText('#result'), /Wait for sync/);
  await page.click('a[href="#sample"]');
  await page.click('#toggle');
  assert.match(await page.innerText('#result'), /Ambiguous/);
  await page.click('a[href="evidence.html"]');
  await page.waitForURL(site + 'evidence.html');
  assert.match(await page.innerText('#summary h2'), /^(No reports yet|Limited reports|Reported use)$/);
  await page.click('header a');
  await page.waitForURL(site + 'index.html');
  await page.click('a[href="release.html"]');
  await page.waitForURL(site + 'release.html');
  assert.match(await page.innerText('h1'), /v0\.5\.0/);
  assert.equal(await page.locator('[download]').getAttribute('href'), site + 'PoolCheck.zip');
  await page.click('a[href="entry.html"]');
  await page.waitForURL(site + 'entry.html');
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  await page.context().setOffline(true);
  await trial(page);
  await page.fill('#pool-offset', '+14:00');
  assert.match(await page.innerText('#pool [role=status]'), /Previous day in UTC/);
  await page.click('#hide');
  assert.ok(await page.isHidden('main'));
  await page.click('#resume');
  assert.equal(await page.inputValue('#pool-amount'), '');
  assert.deepEqual(requests, []);
  console.log('Public demo, evidence, release and disconnected private comparison passed');
}, 1100, site).catch(e => { console.error(e); process.exitCode = 1; });
