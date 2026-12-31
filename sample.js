const toggle = document.querySelector('#toggle');
const second = document.querySelector('#second');
const result = document.querySelector('#result');
const heading = result.querySelector('h2');
const explanation = result.querySelector('p');
const original = [heading.textContent, explanation.textContent, toggle.textContent];

toggle.hidden = false;
function setExample(expanded) {
  second.hidden = !expanded;
  toggle.setAttribute('aria-expanded', String(expanded));
  result.classList.toggle('ambiguous', expanded);
  heading.textContent = expanded ? 'Ambiguous' : original[0];
  explanation.textContent = expanded
    ? 'Both receipts match the amount. One arrived five minutes later and the other fifteen minutes later. Timing alone cannot tell you which one came from the pool.'
    : original[1];
  toggle.textContent = expanded ? 'Remove the second receipt' : original[2];
}

function showScenario(override) {
  const name = location.hash.slice(1) || 'sample';
  const valid = !location.search && ['sample', 'duplicate', 'unsynced'].includes(name);
  document.querySelector('#invalid').hidden = valid;
  const selected = valid ? (typeof override === 'string' ? override : name) : '';
  const waiting = selected === 'unsynced';
  document.querySelector('.paper').hidden = !valid;
  document.querySelector('#sync').hidden = !waiting;
  document.querySelector('#received').hidden = waiting;
  toggle.hidden = waiting || !valid;
  setExample(selected === 'duplicate');
  if (waiting) {
    heading.textContent = 'Wait for sync';
    explanation.textContent = 'Check completed incoming transfers once the wallet finishes syncing.';
  }
  for (const link of document.querySelectorAll('nav a')) {
    link.setAttribute('aria-current', String(link.hash === '#' + selected));
  }
}
toggle.addEventListener('click', () => {
  showScenario(second.hidden ? 'duplicate' : 'sample');
});
for (const link of document.querySelectorAll('nav a')) {
  link.addEventListener('click', () => showScenario(link.hash.slice(1)));
}
window.addEventListener('pageshow', showScenario);
window.addEventListener('hashchange', showScenario);
showScenario();
