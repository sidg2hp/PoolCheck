'use strict';

const PoolCheck = (() => {
  function parseAmount(text) {
    if (typeof text !== 'string' || !/^\d{1,18}(?:\.\d{1,6})?$/.test(text)) {
      throw new RangeError('Use 1–18 whole digits and up to six decimal places, with a dot and no separators.');
    }
    const [whole, fraction = ''] = text.split('.');
    const units = BigInt(whole + fraction.padEnd(6, '0'));
    if (units === 0n) throw new RangeError('Enter a positive XTM amount.');
    return units;
  }

  function parseDate(text) {
    if (typeof text !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(text)) {
      throw new RangeError('Enter a date from 2000 to 2099 as YYYY-MM-DD.');
    }
    const [year, month, day] = text.split('-').map(Number);
    const midnight = Date.UTC(year, month - 1, day);
    if (new Date(midnight).toISOString().slice(0, 10) !== text) {
      throw new RangeError('Check the day and month for this year.');
    }
    return midnight;
  }

  function parseClock(text) {
    if (typeof text !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(text)) {
      throw new RangeError('Use 24-hour time from 00:00 to 23:59.');
    }
    const [hours, minutes] = text.split(':').map(Number);
    return hours * 60 + minutes;
  }

  return { parseAmount, parseDate, parseClock };
})();

if (typeof module !== 'undefined') module.exports = PoolCheck;
