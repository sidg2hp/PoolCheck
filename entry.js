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
const checks = [
  ['paid', 'Does the pool mark this payment as paid?', 'Wait for a paid record. Accrued rewards are still in the pool.'],
  ['synced', 'Is Tari Universe fully synced?', 'Wait for the wallet to finish syncing before using its history.'],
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
  const blocker = checks.find(({ field }) => field.value !== 'yes');
  next.textContent = ready() ? 'Ready for payment details.' : blocker?.help || '';
  records.hidden = !ready();
  if (records.hidden) pool.clear();
}

readiness.addEventListener('change', updateReadiness);
route.addEventListener('change', () => {
  guidance.textContent = routes[route.value] || '';
  readiness.hidden = route.value !== 'direct';
  for (const { field } of checks) field.value = '';
  updateReadiness();
});
