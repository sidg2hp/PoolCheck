const route = document.querySelector('#route');
const guidance = document.querySelector('#guidance');
const routes = {
  direct: 'Supported route. Next, check the payment status and wallet sync.',
  exchange: 'Check the exchange deposit history. A desktop receipt cannot establish exchange credit.',
  converted: 'Look for the converted asset in its destination wallet. The XTM amount will differ.',
  ootle: 'Use your Ootle activity history for L2 TARI transfers.',
  other: 'Confirm the pool, network and destination with your provider before continuing.'
};

route.addEventListener('change', () => {
  guidance.textContent = routes[route.value] || '';
});
