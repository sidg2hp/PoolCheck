const day = document.querySelector('#day');
const preview = document.querySelector('#preview');
const save = document.querySelector('#save');
const notice = document.querySelector('#notice');
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
day.min = localDay(tomorrow);

function updatePreview() {
  notice.textContent = '';
  save.disabled = !day.value || !day.validity.valid || day.value <= localDay();
  preview.textContent = save.disabled ? 'Select a future day to preview the event.' :
    reviewTitle + ' · ' + day.value + ' · All day';
}
day.addEventListener('input', updatePreview);
document.querySelector('#cancel').addEventListener('click', () => {
  day.value = '';
  updatePreview();
  day.focus();
});
save.addEventListener('click', () => {
  updatePreview();
  if (save.disabled) return;
  try {
    const file = new Blob([calendarFile(day.value)], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.download = 'review.ics';
    link.href = URL.createObjectURL(file);
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    link.click();
    notice.textContent = 'Open review.ics in your calendar to import the event.';
  } catch {
    notice.textContent = 'Download unavailable. Add the event manually using the preview.';
  }
});
updatePreview();
