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

document.querySelectorAll('form.needs-validation').forEach(form => {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.checkValidity()) return;

    const isRegister = location.pathname.endsWith('register.html');
    const body = {
      email: form.elements.email.value.trim(),
      password: form.elements.password.value
    };
    if (isRegister) body.full_name = form.elements.full_name.value.trim();

    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const response = await fetch(`${UM.apiBase}/auth/${isRegister ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const result = await response.json();
      if (!response.ok) {
        const details = result.error?.details;
        const detailMessage = Array.isArray(details)
          ? details.map(item => `${(item.loc || []).slice(1).join('.')}: ${item.msg}`).join(' · ')
          : '';
        throw new Error(detailMessage || result.error?.message || result.detail || 'Connexion impossible. Vérifiez les informations saisies.');
      }

      localStorage.setItem('um_access_token', result.access_token);
      localStorage.setItem('um_user', JSON.stringify(result.user));
      const next = new URLSearchParams(location.search).get('next');
      if (!isRegister && next) {
        try {
          const target = new URL(next, location.href);
          if (target.origin === location.origin) {
            location.href = `${target.pathname}${target.search}${target.hash}`;
            return;
          }
        } catch { /* Retour au catalogue si le lien de retour est invalide. */ }
      }
      location.href = 'index.html';
    } catch (error) {
      UM.toast(error.message || 'API inaccessible. Vérifiez que le backend est lancé.');
      submit.disabled = false;
    }
  });
});
