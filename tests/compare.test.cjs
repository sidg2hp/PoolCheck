const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../core.js');

const payout = { microXtm: 12345678n, utcMs: core.parseTime('2027-01-05T12:00Z') };
const row = (minutes, difference = 0n) => ({
  microXtm: payout.microXtm + difference,
  utcMs: payout.utcMs + minutes * 60000
});

test('scan one to ten receipts in source order and count equal amounts outside separately', () => {
  const receipts = [row(20), row(-1441), row(1, 1n), row(2, -1n), row(-1),
    row(0, 1n), row(1800), row(2000, 1n), row(10, 1n), row(12)];
  assert.deepEqual(core.findCandidates(payout, receipts),
    { kind: 'candidates', indexes: [0, 4, 9], outside: 2 });
  assert.deepEqual(core.findCandidates(payout, [row(1441)]),
    { kind: 'none', indexes: [], outside: 1 });
  assert.deepEqual(core.findCandidates(payout, [row(0)]),
    { kind: 'candidates', indexes: [0], outside: 0 });
});

test('invalid sizes and partial records never leak a partial match', () => {
  const incomplete = { kind: 'incomplete', indexes: [], outside: 0 };
  for (const list of [[], Array(11).fill(payout), null, [row(1), row(2000), null],
    [row(1), , row(2)], [row(1), { ...row(2), microXtm: 0n }]]) {
    assert.deepEqual(core.findCandidates(payout, list), incomplete);
  }
  assert.deepEqual(core.findCandidates(undefined, [row(1)]), incomplete);
});

const trial = {
  supported: true, paid: true, synced: true, precise: true, repeated: false,
  payout, receipts: [row(5)]
};

test('unsupported precedes incomplete and missing flags block all candidates', () => {
  assert.deepEqual(core.compare({ supported: false }), { kind: 'unsupported', indexes: [], outside: 0 });
  for (const key of ['supported', 'synced', 'paid', 'precise', 'repeated']) {
    for (const flag of [undefined, null, 'yes', 1]) {
      assert.deepEqual(core.compare({ ...trial, [key]: flag }),
        { kind: 'incomplete', indexes: [], outside: 0 });
    }
  }
  for (const key of ['synced', 'paid', 'precise']) {
    assert.equal(core.compare({ ...trial, [key]: false }).kind, 'incomplete');
  }
});

test('repeated payments and duplicate rows prevent a unique selection', () => {
  assert.equal(core.compare(trial).kind, 'possible');
  assert.equal(core.compare({ ...trial, repeated: true }).kind, 'ambiguous');
  for (const receipts of [[row(1), row(1)], [row(100), row(1)]]) {
    assert.deepEqual(core.compare({ ...trial, receipts }),
      { kind: 'ambiguous', indexes: [0, 1], outside: 0 });
  }
  assert.equal(core.compare({ ...trial, repeated: true, receipts: [row(0, 1n)] }).kind, 'none');
  assert.equal(core.compare({ ...trial, receipts: [row(0), null] }).kind, 'incomplete');
});

test('only a single possible match exposes one-based row and signed UTC difference', () => {
  for (const minutes of [-1440, -5, 0, 5, 1440]) {
    const receipts = [row(0, 1n), row(1441), row(minutes)];
    const result = core.compare({ ...trial, receipts });
    assert.deepEqual(result, {
      kind: 'possible', indexes: [2], outside: 1,
      evidence: { row: 3, deltaMinutes: minutes, microXtm: 12345678n }
    });
  }
  for (const receipts of [[row(0), row(1)], [row(1441)], [null]]) {
    assert.equal(core.compare({ ...trial, receipts }).evidence, undefined);
  }
});

test('search includes both 24-hour endpoints and tracks equal amounts just beyond', () => {
  for (const deltaMinutes of [-1441, -1440, 0, 1440, 1441]) {
    const candidate = Math.abs(deltaMinutes) <= 1440;
    assert.deepEqual(core.comparePair(payout, row(deltaMinutes)), {
      candidate, outside: !candidate, deltaMinutes
    });
    assert.deepEqual(core.comparePair(payout, row(deltaMinutes, 1n)), {
      candidate: false, outside: false, deltaMinutes
    });
  }
});

test('invalid times cannot be mistaken for out-of-window payments', () => {
  for (const utcMs of [NaN, null, 1234, Infinity, '12:00']) {
    assert.throws(() => core.comparePair(payout, { ...payout, utcMs }), RangeError);
  }
});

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
