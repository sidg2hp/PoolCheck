const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calendarFile, localDay } = require('../calendar.js');
const now = new Date(2026, 11, 30, 23, 59);

test('only real future days in local calendar time', () => {
  assert.equal(localDay(now), '2026-12-30');
  for (const day of ['', '2026-12-30', '2026-12-29', '2027-02-29', '2027-04-31', '2027-05-01\r\nURL:x']) {
    assert.throws(() => calendarFile(day, now), RangeError);
  }
});

test('all-day review is one day across leap, month and year boundaries', () => {
  for (const [date, end] of [['2026-12-31','20270101'], ['2027-04-30','20270501'],
    ['2028-02-28','20280229'], ['2028-02-29','20280301']]) {
    const lines = calendarFile(date, now).split('\r\n');
    assert.match(lines[4], /^UID:[a-f0-9-]{36}@poolcheck\.invalid$/);
    assert.match(lines[5], /^DTSTAMP:\d{8}T\d{6}Z$/);
    assert.deepEqual(lines.slice(6), ['DTSTART;VALUE=DATE:' + date.replaceAll('-', ''),
      'DTEND;VALUE=DATE:' + end, 'SUMMARY:Review payment history', 'END:VEVENT', 'END:VCALENDAR', '']);
  }
});
