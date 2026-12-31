'use strict';

// Select by outcome only. Never interpolate record values into shareable text.
const supportText = (() => {
  const messages = Object.freeze({
    unsupported: 'Which service should I use to review a payout that did not go directly to my desktop wallet?',
    incomplete: 'How can I check my pool and wallet histories for repeated payments before comparing them?',
    none: 'I could not find a matching receipt. How can I confirm the net payout after fees and the time zone used by the pool?',
    ambiguous: 'Several entries could explain my payout. How can I distinguish them without sharing my wallet history?',
    possible: 'I found a possible receipt. Is there a way to confirm its source independently of the amount and time?'
  });
  return kind => Object.hasOwn(messages, kind) ? messages[kind] : '';
})();

if (typeof module !== 'undefined') module.exports = supportText;
