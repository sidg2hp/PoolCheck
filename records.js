// Keep values in the active page only. No form submission or persisted draft.
function configureDate(input, label) {
  if (!matchMedia('(pointer: coarse)').matches) return;
  input.type = 'date';
  if (input.type === 'date') {
    input.min = '2000-01-01';
    input.max = '2099-12-31';
    label.textContent = 'Date (2000–2099)';
    return;
  }
  input.inputMode = 'numeric';
  label.textContent = 'Date (YYYY-MM-DD or 8 digits YYYYMMDD)';
  input.addEventListener('input', () => {
    input.value = input.value.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
  });
}

function recordEditor(container, kind) {
  const grid = document.createElement('div');
  grid.className = 'fields';
  const definitions = [
    ['amount', kind === 'payment' ? 'Net amount (XTM)' : 'Received amount (XTM)', '12.345678', PoolCheck.parseAmount],
    ['date', 'Date (YYYY-MM-DD)', '2027-01-05', PoolCheck.parseDate],
    ['clock', 'Time (24-hour)', '12:00', PoolCheck.parseClock],
    ['offset', 'UTC offset', 'Z or +05:30', PoolCheck.parseOffset]
  ];
  const fields = {};
  let record = null;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const validate = document.createElement('button');
  validate.type = 'button';
  validate.textContent = 'Validate ' + kind;

  function previewTime(utcMs) {
    const utc = new Date(utcMs).toISOString().slice(0, 16).replace('T', ' ');
    const day = utc.slice(0, 10);
    const entered = fields.date.input.value;
    const shift = day === entered ? '' : day < entered ? ' · Previous day in UTC' : ' · Next day in UTC';
    return utc + ' UTC' + shift;
  }

  function readTime() {
    return PoolCheck.parseTime(fields.date.input.value + 'T' + fields.clock.input.value + fields.offset.input.value);
  }

  function invalidate() {
    record = null;
    status.textContent = '';
  }

  for (const [key, title, hint, parse] of definitions) {
    const group = document.createElement('div');
    const label = document.createElement('label');
    const input = document.createElement('input');
    const error = document.createElement('span');
    input.id = container.id + '-' + key;
    input.placeholder = hint;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('autocapitalize', 'off');
    input.required = true;
    label.htmlFor = input.id;
    label.textContent = title;
    if (key === 'date') configureDate(input, label);
    error.id = input.id + '-error';
    error.className = 'error';
    input.setAttribute('aria-describedby', error.id);
    function clearError() {
      error.textContent = '';
      input.removeAttribute('aria-invalid');
    }
    input.addEventListener('input', () => {
      invalidate();
      clearError();
      status.setAttribute('aria-live', 'polite');
      try {
        status.textContent = previewTime(readTime());
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
      }
    });
    group.append(label, input, error);
    grid.append(group);
    fields[key] = { input, error, parse, clearError };
  }

  function validateRecord(focusError = true) {
    // A batch check announces the combined result, not every row preview.
    status.setAttribute('aria-live', focusError ? 'polite' : 'off');
    invalidate();
    const values = {};
    let firstInvalid;
    for (const [key, field] of Object.entries(fields)) {
      field.clearError();
      try {
        values[key] = field.parse(field.input.value);
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        field.error.textContent = error.message;
        field.input.setAttribute('aria-invalid', 'true');
        firstInvalid ??= field.input;
      }
    }
    if (firstInvalid) {
      if (focusError) firstInvalid.focus();
      return;
    }
    record = Object.freeze({ microXtm: values.amount, utcMs: readTime() });
    status.textContent = 'Valid ' + kind + ' format · ' + previewTime(record.utcMs);
    return record;
  }
  validate.addEventListener('click', () => validateRecord());

  container.append(grid, validate, status);
  return {
    get value() { return record; },
    validate: validateRecord,
    clear() {
      invalidate();
      for (const field of Object.values(fields)) {
        field.input.value = '';
        field.clearError();
      }
    }
  };
}
