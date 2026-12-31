const test = require('node:test');
const assert = require('node:assert/strict');
const { compare, parseTime, parseAmount } = require('../core.js');
const record = (clock, amount = '12.345678') => ({
  utcMs: parseTime('2027-01-05T' + clock), microXtm: parseAmount(amount)
});
const first = record('17:35+05:30');
for (const [name, receipts, kind, indexes] of [
  ['single plausible receipt', [first], 'possible', [0]],
  ['two identical amounts', [first, record('12:15Z')], 'ambiguous', [0, 1]],
  ['nearby unrelated amount', [record('12:05Z', '12.345679')], 'none', []]
]) {
  test(name, () => {
    const result = compare({ supported: true, paid: true, synced: true, precise: true,
      repeated: false, payout: record('12:00Z'), receipts });
    assert.equal(result.kind, kind);
    assert.deepEqual(result.indexes, indexes);
    assert.equal('sender' in result, false);
  });
}
