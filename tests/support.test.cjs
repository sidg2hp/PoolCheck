const test = require('node:test');
const assert = require('node:assert/strict');
const supportText = require('../support.js');

test('each outcome has a distinct fixed question without personal data', () => {
  const kinds = ['unsupported', 'incomplete', 'none', 'ambiguous', 'possible'];
  const messages = kinds.map(kind => supportText(kind));
  assert.equal(new Set(messages).size, kinds.length);
  for (const message of messages) {
    assert.match(message, /^[A-Za-z ,.]+\?$/);
    assert.doesNotMatch(message, /XTM|UTC|receipt-|@|https/i);
  }
  for (const key of [null, undefined, 'constructor', 'private record']) assert.equal(supportText(key), '');
});
