// Page : index.html

document.querySelectorAll('form[data-autosubmit] select').forEach(select => {
  select.addEventListener('change', () => select.form.submit());
});