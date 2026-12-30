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

  return { parseAmount };
})();

if (typeof module !== 'undefined') module.exports = PoolCheck;
