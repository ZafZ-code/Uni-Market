// Code commun : toast, validation, confirmation, alertes, mode aperçu
window.UM = {
  preview: document.body.hasAttribute('data-static'),
  previewActions: [], // chaque page ajoute ici sa simulation (retourne true si gérée)

  toast(text) {
    const box = document.createElement('div');
    box.className = 'toast align-items-center text-bg-dark border-0';
    box.setAttribute('role', 'alert');
    box.innerHTML =
      '<div class="d-flex"><div class="toast-body"></div>' +
      '<button type="button" class="btn-close btn-close-white me-2 m-auto" ' +
      'data-bs-dismiss="toast" aria-label="Fermer"></button></div>';
    box.querySelector('.toast-body').textContent = text;
    document.getElementById('toasts').appendChild(box);
    new bootstrap.Toast(box, { delay: 4000 }).show();
    box.addEventListener('hidden.bs.toast', () => box.remove());
  }
};

// Validation des formulaires
document.querySelectorAll('form.needs-validation').forEach(form => {
  form.addEventListener('submit', event => {
    form.querySelectorAll('[data-match]').forEach(field => {
      const other = document.getElementById(field.dataset.match);
      field.setCustomValidity(field.value !== other.value ? 'Valeurs différentes' : '');
    });
    if (!form.checkValidity()) {
      event.preventDefault();
      event.stopPropagation();
    }
    form.classList.add('was-validated');
  });
});

// Confirmation avant action sensible
document.querySelectorAll('form[data-confirm]').forEach(form => {
  form.addEventListener('submit', event => {
    if (!confirm(form.dataset.confirm)) event.preventDefault();
  });
});

// Fermeture automatique des alertes
document.querySelectorAll('.alert-success, .alert-info').forEach(alert => {
  setTimeout(() => bootstrap.Alert.getOrCreateInstance(alert).close(), 5000);
});

// Mode aperçu : aucun envoi réel (doit rester après les handlers ci-dessus)
if (UM.preview) {
  document.querySelectorAll('form[method="post"]').forEach(form => {
    form.addEventListener('submit', event => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      if (!UM.previewActions.some(action => action(form))) {
        UM.toast("Aperçu : rien n'a été enregistré (pas encore de serveur).");
      }
    });
  });
}