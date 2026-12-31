const test = require('node:test');
const assert = require('node:assert/strict');
const { compare, parseTime } = require('../core.js');

function* permutations(rows) {
  if (!rows.length) yield [];
  for (const row of rows) {
    for (const rest of permutations(rows.filter(other => other !== row))) yield [row, ...rest];
  }
}

test('candidate identities survive order, equivalent local times and unrelated receipts', () => {
  const instants = ['2028-03-01T00:00Z', '2028-02-29T19:00-05:00', '2028-03-01T05:30+05:30'];
  const midnight = Date.UTC(2028, 2, 1);
  let cases = 0;
  for (const stamp of instants) {
    const payout = { utcMs: parseTime(stamp), microXtm: 9007199254740993n };
    const row = (id, delta, extra = 0n) => ({
      id, utcMs: midnight + delta * 60000, microXtm: payout.microXtm + extra
    });
    const hits = [row('before', -1440), row('same', 0), row('after', 1440)];
    for (let count = 0; count <= hits.length; count++) {
      const selected = hits.slice(0, count);
      for (const order of permutations([...selected, row('late', 1441), row('early', -1441)])) {
        for (let at = -1; at <= order.length; at++) {
          const receipts = order.slice();
          if (at >= 0) receipts.splice(at, 0, row('different', 0, 1n));
          const result = compare({ supported: true, paid: true, synced: true, precise: true,
            repeated: false, payout, receipts });
          assert.equal(result.kind, count > 1 ? 'ambiguous' : count ? 'possible' : 'none');
          assert.deepEqual(result.indexes.map(i => receipts[i].id).sort(), selected.map(r => r.id).sort());
          assert.equal(result.outside, 2);
          if (count === 1) assert.equal(receipts[result.evidence.row - 1].id, 'before');
          cases++;
        }
      }
    }
  }
  assert.equal(cases, 3 * (2 * 4 + 6 * 5 + 24 * 6 + 120 * 7));
});
