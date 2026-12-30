const test = require('node:test');
const assert = require('node:assert/strict');
const html = require('node:fs').readFileSync('index.html', 'utf8');

test('sample records have equal amounts and show the five-minute offset', () => {
  assert.equal(html.match(/12\.345678/g).length, 2);
  for (const time of ['12:00 UTC', '17:35 IST', '12:05 UTC']) assert.ok(html.includes(time));
  assert.equal(Date.parse('2027-01-05T17:35+05:30') - Date.parse('2027-01-05T12:00Z'), 300000);
  assert.match(html, /Possible match/);
});

test('fictional walkthrough never asks for credentials or loads remote assets', () => {
  assert.match(html, /fictional/);
  assert.doesNotMatch(html, /<input|<form|(?:src|href)="(?:https?:)?\/\//i);
  assert.match(html, /connect-src 'none'/);
});
