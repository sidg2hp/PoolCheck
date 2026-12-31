const { check, trial } = require('./browser.cjs');
const assert = require('node:assert/strict');

const sentinel = '8729354.630281';
check(async page => {
  const events = [];
  page.on('request', req => events.push(req.url(), req.postData() || ''));
  page.on('console', msg => events.push(msg.text()));
  page.on('framenavigated', frame => events.push(frame.url()));
  async function audit(afterReset) {
    const sinks = await page.evaluate(reset => ({
      url: location.href,
      history: history.state,
      local: { ...localStorage },
      session: { ...sessionStorage },
      cookie: document.cookie,
      title: document.title,
      restored: reset ? [
        document.body.textContent, ...Array.from(document.querySelectorAll('input'), i => i.value),
        pool.value?.microXtm.toString(), ...receipts.rows.map(row => row.editor.value?.microXtm.toString())
      ] : []
    }), afterReset);
    for (const [name, value] of Object.entries({ ...sinks, events })) {
      const text = JSON.stringify(value);
      if (text.includes(sentinel) || text.includes(sentinel.replace('.', ''))) {
        throw new Error('Synthetic payment leaked to ' + name);
      }
    }
    assert.deepEqual(events, []);
    assert.deepEqual(sinks.local, {});
    assert.deepEqual(sinks.session, {});
  }
  await trial(page, sentinel);
  await audit(false);
  await page.click('#reset');
  await audit(true);
  // Prove the same audit fails when a test-only storage regression is injected.
  await page.evaluate(value => sessionStorage.setItem('synthetic', value), sentinel);
  await assert.rejects(audit(true), /leaked to session/);
  await page.evaluate(() => sessionStorage.removeItem('synthetic'));
  await audit(true);
  console.log('Privacy audit passed and detected deliberate fixture leak');
}).catch(e => { console.error(e); process.exitCode = 1; });
