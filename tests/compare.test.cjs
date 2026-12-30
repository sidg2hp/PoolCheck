const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../core.js');

test('net equality ignores trailing zeros but never rounds a micro-XTM', () => {
  const equal = (a, b) => core.sameNetAmount(core.parseAmount(a), core.parseAmount(b));
  assert.equal(equal('12.3', '12.300000'), true);
  assert.equal(equal('12.345678', '12.345677'), false);
  assert.equal(equal('999999999999999999.999999', '999999999999999999.999998'), false);
});

test('missing or unnormalized values cannot compare equal', () => {
  for (const value of [null, undefined, 0n, -1n, 1, '1', 10n ** 24n]) {
    assert.throws(() => core.sameNetAmount(value, value), RangeError);
    assert.throws(() => core.sameNetAmount(1n, value), RangeError);
  }
});
