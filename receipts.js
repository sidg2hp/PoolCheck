function receiptList(container, onChange) {
  const add = document.querySelector('#add');
  const count = document.querySelector('#count');
  const rows = [];
  let serial = 0;

  function refresh() {
    count.textContent = rows.length + ' of 10';
    add.disabled = rows.length >= 10;
    rows.forEach(({ node, title }, index) => {
      title.textContent = 'Receipt ' + (index + 1);
      node.querySelector('button').setAttribute('aria-label', 'Validate receipt ' + (index + 1));
    });
  }

  function append(focus) {
    if (rows.length >= 10) return;
    const node = document.createElement('div');
    node.id = ++serial === 1 ? 'receipt' : 'receipt-' + serial;
    node.className = 'receipt-row';
    node.setAttribute('role', 'group');
    const title = document.createElement('h3');
    title.id = node.id + '-title';
    node.setAttribute('aria-labelledby', title.id);
    node.append(title);
    const editor = recordEditor(node, 'receipt');
    container.append(node);
    rows.push({ node, title, editor });
    refresh();
    if (focus) {
      onChange();
      node.querySelector('input').focus();
    }
  }

  function reset() {
    for (const row of rows) row.editor.clear();
    rows.length = 0;
    serial = 0;
    container.replaceChildren();
    append(false);
  }

  add.addEventListener('click', () => append(true));
  reset();
  return { rows, reset };
}
