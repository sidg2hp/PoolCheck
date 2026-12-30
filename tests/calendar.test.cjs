const test = require('node:test');
const assert = require('node:assert/strict');
const { parseDate, parseClock } = require('../core.js');

test('real dates round trip independently of host timezone', () => {
  for (const day of ['2000-01-01', '2000-02-29', '2028-02-29', '2099-12-31']) {
    assert.equal(parseDate(day), Date.parse(day + 'T00:00Z'));
  }
});

test('invalid days cannot overflow into the next month', () => {
  for (const day of ['2027-02-29','2027-04-31','2027-00-01','2027-13-01','2027-03-00',
    '1999-12-31','2100-01-01','2027-4-04','2027-01-01Z', '', null]) {
    assert.throws(() => parseDate(day), RangeError);
  }
});

test('clock accepts only HH:mm at minute precision', () => {
  assert.equal(parseClock('00:00'), 0);
  assert.equal(parseClock('23:59'), 1439);
  for (const time of ['24:00', '12:60', '1:10', '12:00:00', '', null]) {
    assert.throws(() => parseClock(time), RangeError);
  }
});
