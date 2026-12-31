const { check, trial } = require('./browser.cjs');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');

async function verify(page) {
  await page.context().setOffline(true);
  await trial(page);
  await page.evaluate(() => {
    window.blocked = [];
    document.addEventListener('securitypolicyviolation', e => window.blocked.push(e.effectiveDirective));
    fetch('https://example.invalid/blocked').catch(() => {});
    const script = document.createElement('script');
    script.src = 'https://example.invalid/blocked.js';
    document.body.append(script);
    const form = document.createElement('form');
    form.action = 'https://example.invalid/blocked';
    document.body.append(form);
    form.submit();
  });
  await page.waitForFunction(() => ['connect-src', 'script-src-elem', 'form-action'].every(d => window.blocked.includes(d)));
  assert.match(await page.innerText('#comparison'), /Possible match/);
}

(async () => {
  await check(verify);
  const server = http.createServer((req, res) => {
    const file = req.url.slice(1);
    if (!/^[a-z]+\.(html|css|js)$/.test(file) || !fs.existsSync(file)) return res.writeHead(404).end();
    const types = { html: 'text/html', css: 'text/css', js: 'text/javascript' };
    res.setHeader('Content-Type', types[file.split('.')[1]]);
    res.end(fs.readFileSync(file));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    await check(verify, 1100, 'http://127.0.0.1:' + server.address().port + '/entry.html');
    console.log('File and HTTP isolation passed');
  } finally { server.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
