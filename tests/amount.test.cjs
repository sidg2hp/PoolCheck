const test = require('node:test');
const assert = require('node:assert/strict');
const { parseAmount } = require('../core.js');

test('amounts stay exact down to a micro-XTM, including above Number precision', () => {
  assert.equal(parseAmount('12.345678'), 12345678n);
  assert.equal(parseAmount('0.000001'), 1n);
  assert.equal(parseAmount('12'), 12000000n);
  assert.equal(parseAmount('0012.3'), parseAmount('12.300000'));
  assert.equal(parseAmount('999999999999999999.999999'), 10n ** 24n - 1n);
});

test('reject zero, rounding, grouping, pasted whitespace and non-decimal input', () => {
  for (const text of ['0','0.000000','-1','+1','1e2','1,234','1.1234567','1.','', '.4',
    ' 1','1 ','1 2','1\n','NaN','9'.repeat(19), 1, null, undefined]) {
    assert.throws(() => parseAmount(text), RangeError, String(text));
  }
});
