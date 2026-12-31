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

toggle.addEventListener('click', () => setExample(second.hidden));
window.addEventListener('pageshow', () => setExample(false));
