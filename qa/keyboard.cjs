const { check } = require('./browser.cjs');
const assert = require('node:assert/strict');

check(async page => {
  const press = key => page.keyboard.press(key);
  async function tabTo(selector) {
    for (let i = 0; i < 12; i++) {
      if (await page.evaluate(s => document.activeElement.matches(s), selector)) return;
      await press('Tab');
    }
    throw new Error('Keyboard could not reach ' + selector);
  }
  async function choose(id, key = 'ArrowDown') {
    await tabTo('#' + id);
    await press(key);
  }
  async function record(id, time) {
    for (const [field, text] of Object.entries({ amount: '10', date: '2027-01-05', clock: time, offset: 'Z' })) {
      await tabTo('#' + id + '-' + field);
      await page.keyboard.type(text);
    }
  }
  for (const id of ['route', 'paid', 'synced', 'precise']) await choose(id);
  await record('pool', '12:00');
  await choose('direction');
  await record('receipt', '12:10');
  await choose('add', 'Enter');
  await record('receipt-2', '12:05');
  await choose('repeat');
  await page.evaluate(() => {
    window.updates = 0;
    new MutationObserver(events => {
      window.updates += events.filter(e => e.addedNodes.length).length;
    }).observe(document.querySelector('#comparison'), { childList: true, subtree: true });
  });
  await choose('compare', 'Enter');
  const status = page.locator('#comparison[role=status][aria-atomic=true]');
  assert.match(await status.innerText(), /Ambiguous/);
  assert.equal(await page.evaluate(() => window.updates), 1);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'compare');
  assert.equal(await page.getByRole('button', { name: /review amount/ }).count(), 2);
  await press('Tab');
  await press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'receipt-amount');
  console.log('Keyboard-only comparison and one atomic result update passed');
}).catch(e => { console.error(e); process.exitCode = 1; });
