const reviewTitle = 'Review payment history';

function localDay(now = new Date()) {
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')].join('-');
}

function calendarFile(day, now = new Date()) {
  const start = new Date(day + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(start.getTime()) ||
      start.toISOString().slice(0, 10) !== day || day <= localDay(now) || day === '9999-12-31') {
    throw new RangeError('Choose a valid future date before 31 December 9999.');
  }
  // DATE values are floating calendar days. DTEND is exclusive.
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PoolCheck//Review//EN',
    'BEGIN:VEVENT', 'UID:' + crypto.randomUUID() + '@poolcheck.invalid',
    'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + day.replaceAll('-', ''),
    'DTEND;VALUE=DATE:' + end.toISOString().slice(0, 10).replaceAll('-', ''),
    'SUMMARY:' + reviewTitle, 'END:VEVENT', 'END:VCALENDAR', ''
  ].join('\r\n');
}

if (typeof module !== 'undefined') module.exports = { calendarFile, localDay };
