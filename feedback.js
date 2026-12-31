const visit = document.querySelector('#visit');
const reply = document.querySelector('#reply');
function discard() {
  visit.value = '';
  reply.textContent = '';
}
visit.addEventListener('change', () => {
  reply.textContent = visit.value ? 'PoolCheck visit · ' + visit.value : '';
});
document.querySelector('#discard').addEventListener('click', () => {
  discard();
  visit.focus();
});
window.addEventListener('pageshow', discard);
window.addEventListener('pagehide', discard);
