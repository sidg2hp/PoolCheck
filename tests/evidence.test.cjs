const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('pilot page separates public feedback from measured use', () => {
  const html = fs.readFileSync('evidence.html', 'utf8');
  assert.match(html, /id="summary">\s*<h2>(No reports yet|Limited reports|Reported use)<\/h2>/);
  for (const required of ['datetime=', 'Distinct tester', 'Return visit', 'exclude', 'self-reports', 'public GitHub issue', 'Never post', 'below five', 'pilot.md']) {
    assert.ok(html.includes(required), required);
  }
  assert.doesNotMatch(html, /<form|<script|<iframe|<input|\d+ (testers|users)/i);
  for (const file of ['index.html', 'entry.html']) assert.ok(fs.readFileSync(file, 'utf8').includes('href="evidence.html"'));
});
