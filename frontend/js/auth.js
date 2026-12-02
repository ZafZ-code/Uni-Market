// Pages : login.html, register.html

document.querySelectorAll('[data-toggle-password]').forEach(button => {
  button.addEventListener('click', () => {
    const field = document.getElementById(button.dataset.togglePassword);
    const hidden = field.type === 'password';
    field.type = hidden ? 'text' : 'password';
    button.querySelector('i').className = hidden ? 'bi bi-eye-slash' : 'bi bi-eye';
    button.setAttribute('aria-label', hidden ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
  });
});

// Aperçu : connexion / inscription -> accueil
UM.previewActions.push(() => {
  if (!/login|register/.test(location.pathname)) return false;
  location.href = 'index.html';
  return true;
});