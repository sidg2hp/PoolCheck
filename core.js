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

  function parseOffset(text) {
    if (text === 'Z') return 0;
    // -00:00 can denote an unknown local offset. Require an explicit choice.
    if (typeof text !== 'string' || !/^[+-](?:0\d|1[0-3]):[0-5]\d$|^[+-]14:00$/.test(text) || text === '-00:00') {
      throw new RangeError('Use Z for UTC or a known offset from −14:00 to +14:00, such as +05:30.');
    }
    const [hours, minutes] = text.slice(1).split(':').map(Number);
    return (text[0] === '-' ? -1 : 1) * (hours * 60 + minutes);
  }

  function parseTime(text) {
    if (typeof text !== 'string' || text[10] !== 'T') {
      throw new RangeError('Include a date, time and UTC offset.');
    }
    const day = parseDate(text.slice(0, 10));
    const clock = parseClock(text.slice(11, 16));
    const offset = parseOffset(text.slice(16));
    return day + (clock - offset) * 60000;
  }

  function sameNetAmount(left, right) {
    for (const amount of [left, right]) {
      if (typeof amount !== 'bigint' || amount <= 0n || amount >= 10n ** 24n) {
        throw new RangeError('Expected a positive amount in micro-XTM.');
      }
    }
    return left === right;
  }

  const minute = 60000;
  const searchMinutes = 24 * 60;

  function comparePair(payout, receipt) {
    for (const time of [payout?.utcMs, receipt?.utcMs]) {
      if (!Number.isSafeInteger(time) || time % minute !== 0 || !Number.isFinite(new Date(time).getTime())) {
        throw new RangeError('Expected a UTC timestamp at minute precision.');
      }
    }
    const deltaMinutes = receipt.utcMs / minute - payout.utcMs / minute;
    const equal = sameNetAmount(payout.microXtm, receipt.microXtm);
    const within = Math.abs(deltaMinutes) <= searchMinutes;
    return { candidate: equal && within, outside: equal && !within, deltaMinutes };
  }

  function emptyResult(kind) {
    return { kind, indexes: [], outside: 0 };
  }

  function findCandidates(payout, receipts) {
    if (!Array.isArray(receipts) || receipts.length < 1 || receipts.length > 10) {
      return emptyResult('incomplete');
    }
    const indexes = [];
    let outside = 0;
    try {
      for (const [index, receipt] of receipts.entries()) {
        const pair = comparePair(payout, receipt);
        if (pair.candidate) indexes.push(index);
        if (pair.outside) outside++;
      }
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      // A missing or invalid row could have been a second candidate.
      return emptyResult('incomplete');
    }
    return { kind: indexes.length ? 'candidates' : 'none', indexes, outside };
  }

  function compare(input) {
    if (input?.supported === false) return emptyResult('unsupported');
    if (input?.supported !== true || input.paid !== true || input.synced !== true ||
        input.precise !== true || typeof input.repeated !== 'boolean') {
      return emptyResult('incomplete');
    }
    const scan = findCandidates(input.payout, input.receipts);
    if (scan.kind !== 'candidates') return scan;
    const ambiguous = input.repeated || scan.indexes.length > 1;
    if (ambiguous) return { ...scan, kind: 'ambiguous' };

    const index = scan.indexes[0];
    const receipt = input.receipts[index];
    const deltaMinutes = (receipt.utcMs - input.payout.utcMs) / minute;
    return {
      ...scan, kind: 'possible',
      evidence: { row: index + 1, deltaMinutes, microXtm: receipt.microXtm }
    };
  }

  return {
    parseAmount, parseDate, parseClock, parseOffset, parseTime,
    sameNetAmount, comparePair, findCandidates, compare
  };
})();

if (typeof module !== 'undefined') module.exports = PoolCheck;
