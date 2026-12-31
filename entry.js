const route = document.querySelector('#route');
const guidance = document.querySelector('#guidance');
const routes = {
  direct: 'Supported route. Next, check the payment status and wallet sync.',
  exchange: 'Check the exchange deposit history. A desktop receipt cannot establish exchange credit.',
  converted: 'Look for the converted asset in its destination wallet. The XTM amount will differ.',
  ootle: 'Use your Ootle activity history for L2 TARI transfers.',
  other: 'Confirm the pool, network and destination with your provider before continuing.'
};

const readiness = document.querySelector('#readiness');
const next = document.querySelector('#next');
const records = document.querySelector('#records');
const pool = recordEditor(document.querySelector('#pool'), 'payment');
const direction = document.querySelector('#direction');
const receiptPanel = document.querySelector('#receipt-panel');
const receipts = receiptList(document.querySelector('#rows'), invalidateComparison);
const review = document.querySelector('#review');
const repeat = document.querySelector('#repeat');
const comparison = document.querySelector('#comparison');

const changed = document.querySelector('#changed');
const errors = document.querySelector('#errors');
const support = document.querySelector('#support');
const message = document.querySelector('#message');
const copy = document.querySelector('#copy');
const copyStatus = document.querySelector('#copy-status');
let previewVersion = 0;

function previewSupport(kind) {
  previewVersion++;
  copy.disabled = false;
  copyStatus.textContent = '';
  message.textContent = supportText(kind);
  support.hidden = !message.textContent;
}

copy.addEventListener('click', async () => {
  if (support.hidden || !message.textContent || copy.disabled) return;
  const version = previewVersion;
  copy.disabled = true;
  copyStatus.textContent = 'Copying…';
  try {
    await navigator.clipboard.writeText(message.textContent);
    if (version === previewVersion) copyStatus.textContent = 'Question copied.';
  } catch {
    if (version !== previewVersion) return;
    copyStatus.textContent = 'Automatic copy unavailable. Copy the selected question manually.';
    const range = document.createRange();
    range.selectNodeContents(message);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  } finally {
    if (version === previewVersion) copy.disabled = false;
  }
});

function summarizeErrors() {
  const invalid = records.querySelectorAll('input[aria-invalid="true"]');
  errors.hidden = !invalid.length;
  errors.replaceChildren();
  if (!invalid.length) return;
  const title = document.createElement('h2');
  title.textContent = 'Check these fields';
  const list = document.createElement('ul');
  for (const field of invalid) {
    const source = field.closest('.receipt-row')?.querySelector('h3').textContent || 'Pool payment';
    const link = document.createElement('a');
    link.href = '#' + field.id;
    link.textContent = source + ' · ' + field.labels[0].textContent;
    link.addEventListener('click', event => {
      event.preventDefault();
      field.focus();
    });
    const item = document.createElement('li');
    item.append(link, ' — ', document.getElementById(field.id + '-error').textContent);
    list.append(item);
  }
  errors.append(title, list);
}

function clearResult() {
  delete comparison.dataset.outcome;
  previewSupport();
  comparison.replaceChildren();
  for (const { node, title } of receipts.rows) {
    node.classList.remove('candidate');
    title.querySelector('.flag')?.remove();
  }
}

function markEdited() {
  if (comparison.hasChildNodes()) changed.hidden = false;
  clearResult();
}

function invalidateComparison() {
  markEdited();
  repeat.value = '';
  if (!errors.hidden) summarizeErrors();
}

records.addEventListener('input', event => {
  if (event.target.matches('input')) invalidateComparison();
});
repeat.addEventListener('change', markEdited);

function showResult(title, detail, ...extra) {
  const heading = document.createElement('h2');
  const description = document.createElement('p');
  heading.textContent = title;
  description.textContent = detail;
  comparison.replaceChildren(heading, description, ...extra);
}

function candidateList(indexes, incoming, payment) {
  const list = document.createElement('ul');
  list.className = 'candidates';
  for (const index of indexes) {
    const { node, title } = receipts.rows[index];
    node.classList.add('candidate');
    const flag = document.createElement('span');
    flag.className = 'flag';
    flag.textContent = 'Candidate';
    title.append(flag);
    const delta = PoolCheck.comparePair(payment, incoming[index]).deltaMinutes;
    const item = document.createElement('li');
    const jump = document.createElement('button');
    jump.type = 'button';
    jump.textContent = 'Receipt ' + (index + 1);
    jump.setAttribute('aria-label', 'Receipt ' + (index + 1) + ' — review amount');
    jump.addEventListener('click', () => node.querySelector('input').focus());
    item.append(jump, ' · ' + (delta > 0 ? '+' : '') + delta + ' min');
    list.append(item);
  }
  return list;
}

records.addEventListener('click', event => {
  if (!errors.hidden && event.target.matches('.fields + button')) summarizeErrors();
});

document.querySelector('#compare').addEventListener('click', event => {
  // A second pointer click must not announce an unchanged result twice.
  if (event.detail > 1 && comparison.hasChildNodes()) return;
  clearResult();
  changed.hidden = true;
  if (!ready() || direction.value !== 'incoming') return;
  const payment = pool.validate(false);
  const incoming = receipts.rows.map(row => row.editor.validate(false));
  summarizeErrors();
  if (!payment || incoming.some(value => !value)) {
    records.querySelector('input[aria-invalid="true"]').focus();
    return;
  }
  const result = PoolCheck.compare({
    supported: route.value === 'direct' && direction.value === 'incoming',
    ...Object.fromEntries(checks.map(({ field }) => [field.id, field.value === 'yes'])),
    repeated: { yes: true, no: false }[repeat.value],
    payout: payment,
    receipts: incoming
  });
  previewSupport(result.kind);
  comparison.dataset.outcome = result.kind;
  if (result.kind === 'incomplete') {
    showResult('More information needed', 'Check both histories for other entries with the same amount.');
  } else if (result.kind === 'none') {
    const action = result.outside
      ? 'The net amount agrees on at least one receipt more than 24 hours before or after the payout. Recheck the dates and UTC offsets.'
      : 'The amounts differ. Check the net payout after fees and look for another completed receipt.';
    showResult('No match in the entered receipts', action + ' This result covers only the entries you checked. Recheck after the next wallet update. If still missing, ask pool support to confirm payout status.');
  } else if (result.kind === 'ambiguous') {
    const explanation = result.indexes.length > 1
      ? 'Several receipts match the net amount. Timing alone cannot identify the payment.'
      : 'You reported another entry with this amount. The listed receipt is only one possibility.';
    showResult('Ambiguous', explanation + ' Compare the original records for duplicate entries and check the time zones. Keep all candidates until you can distinguish them using independent records.',
      candidateList(result.indexes, incoming, payment));
  } else if (result.kind === 'possible') {
    const { row, deltaMinutes, microXtm } = result.evidence;
    const digits = microXtm.toString().padStart(7, '0');
    const amount = digits.slice(0, -6) + '.' + digits.slice(-6);
    const signed = deltaMinutes > 0 ? '+' + deltaMinutes : String(deltaMinutes);
    const timing = deltaMinutes === 0 ? 'in the same minute as' :
      deltaMinutes > 0 ? 'after' : 'before';
    showResult('Possible match', 'Receipt ' + row + ' and the net payout both show ' +
      amount + ' XTM. The receipt is ' + timing + ' the payout (' + signed + ' min). Check the original histories before marking it reconciled.');
  }
});
const reason = document.querySelector('#reason');
const reasons = {
  pending: 'Wait until the incoming transfer is complete.',
  outgoing: 'Choose a received payment. This transfer left your wallet.',
  unknown: 'Confirm that this is a completed incoming L1 XTM transfer.'
};

function updateReceipt() {
  receipts.reset();
  invalidateComparison();
  receiptPanel.hidden = !ready() || direction.value !== 'incoming';
  review.hidden = receiptPanel.hidden;
  if (review.hidden) changed.hidden = true;
  reason.textContent = reasons[direction.value] || '';
}
direction.addEventListener('change', updateReceipt);
const checks = [
  ['paid', 'Does the pool mark this payment as paid?', 'Wait for a paid record. Accrued rewards are still in the pool.'],
  ['synced', 'Is Tari Universe fully synced?', 'Wait for the wallet to finish syncing before using its history. Then reopen incoming transfers and check for a completed receipt.'],
  ['precise', 'Can you see the exact net XTM after fees?', 'Check fees and precision. A rounded amount cannot be used.']
].map(([id, question, help]) => {
  const label = document.createElement('label');
  label.textContent = question;
  const field = document.createElement('select');
  field.id = id;
  field.autocomplete = 'off';
  field.add(new Option('Choose an answer', ''));
  field.add(new Option('Yes', 'yes'));
  field.add(new Option('No', 'no'));
  field.add(new Option('Unsure', 'unknown'));
  label.append(field);
  document.querySelector('#questions').append(label);
  return { field, help };
});

function ready() {
  return route.value === 'direct' && checks.every(({ field }) => field.value === 'yes');
}

function updateReadiness() {
  invalidateComparison();
  const blocker = checks.find(({ field }) => field.value !== 'yes');
  next.textContent = ready() ? 'Ready for payment details.' : blocker?.help || '';
  records.hidden = !ready();
  if (records.hidden) {
    pool.clear();
    direction.value = '';
    updateReceipt();
  }
}

readiness.addEventListener('change', updateReadiness);
function updateRoute() {
  guidance.textContent = routes[route.value] || '';
  readiness.hidden = route.value !== 'direct';
  for (const { field } of checks) field.value = '';
  updateReadiness();
  if (route.value && route.value !== 'direct') previewSupport('unsupported');
}

function clearSession() {
  route.value = '';
  updateRoute();
}

document.querySelector('#another').addEventListener('click', () => {
  updateRoute();
  checks[0].field.focus();
});
document.querySelector('#reset').addEventListener('click', () => {
  clearSession();
  route.focus();
});
route.addEventListener('change', updateRoute);
document.querySelector('#demo').addEventListener('click', clearSession);
const workspace = document.querySelector('main');
const resume = document.querySelector('#resume');
const hide = document.querySelector('#hide');
function hideAndClear() {
  if (workspace.hidden) return;
  workspace.hidden = true;
  clearSession();
  hide.hidden = true;
  resume.hidden = false;
  resume.focus();
}
hide.addEventListener('click', hideAndClear);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.isComposing) hideAndClear();
});
resume.addEventListener('click', () => {
  resume.hidden = true;
  hide.hidden = false;
  workspace.hidden = false;
  route.focus();
});
let restoreTimer;
window.addEventListener('pagehide', () => {
  clearTimeout(restoreTimer);
  workspace.hidden = true;
  clearSession();
});
window.addEventListener('pageshow', () => {
  workspace.hidden = true;
  clearTimeout(restoreTimer);
  // History traversal can restore controls after pageshow, before the next task.
  restoreTimer = setTimeout(() => {
    clearSession();
    workspace.hidden = !resume.hidden;
  }, 0);
});
clearSession();
route.disabled = false;
document.querySelector('#print').addEventListener('click', () => window.print());
