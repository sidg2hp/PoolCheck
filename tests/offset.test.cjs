const test = require('node:test');
const assert = require('node:assert/strict');
const { parseTime } = require('../core.js');

test('each record carries an independent UTC offset', () => {
  const expected = parseTime('2027-01-05T12:05Z');
  for (const time of ['17:35+05:30', '17:50+05:45', '08:35-03:30', '12:05+00:00']) {
    assert.equal(parseTime('2027-01-05T' + time), expected);
  }
});

test('both offset limits allow a UTC date rollover', () => {
  assert.equal(parseTime('2027-01-01T00:01+14:00'), Date.parse('2026-12-31T10:01Z'));
  assert.equal(parseTime('2028-02-29T23:59-14:00'), Date.parse('2028-03-01T13:59Z'));
});

test('missing, unknown, malformed and oversized offsets fail closed', () => {
  for (const offset of ['', '-00:00', 'IST', '+14:01', '-14:01', '+15:00', '+03:60', 'z', '+0530', 'Z ']) {
    assert.throws(() => parseTime('2027-01-05T12:05' + offset), RangeError);
  }
  assert.throws(() => parseTime('2027-01-05 12:05Z'), RangeError);
});
