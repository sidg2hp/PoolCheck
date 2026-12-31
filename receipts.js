function receiptList(container, onChange) {
  const add = document.querySelector('#add');
  const count = document.querySelector('#count');
  const rows = [];
  let serial = 0;

  function refresh() {
    count.textContent = rows.length + ' of 10';
    add.disabled = rows.length >= 10;
    rows.forEach(({ node, title, remove }, index) => {
      title.textContent = 'Receipt ' + (index + 1);
      remove.hidden = rows.length === 1;
      remove.setAttribute('aria-label', 'Remove receipt ' + (index + 1));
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
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove';
    remove.textContent = 'Remove';
    node.append(remove);
    const row = { node, title, editor, remove };
    rows.push(row);
    remove.addEventListener('click', event => {
      if (event.detail > 1) return;
      const index = rows.indexOf(row);
      if (index < 0 || rows.length === 1) return;
      editor.clear();
      rows.splice(index, 1);
      node.remove();
      refresh();
      onChange();
      (rows[index] || rows.at(-1)).node.querySelector('input').focus();
    });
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

  add.addEventListener('click', event => {
    if (event.detail <= 1) append(true);
  });
  reset();
  return { rows, reset };
}
