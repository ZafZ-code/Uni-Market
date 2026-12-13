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

if (location.pathname.endsWith('login.html')) {
  const params = new URLSearchParams(location.search);
  const emailField = document.getElementById('email');
  if (emailField && params.has('email')) emailField.value = params.get('email');
  if (params.get('password_changed') === '1') {
    const form = document.querySelector('form.needs-validation');
    const notice = document.createElement('div');
    notice.className = 'alert alert-success';
    notice.setAttribute('role', 'status');
    notice.textContent = 'Mot de passe changé avec succès. Connectez-vous avec votre nouveau mot de passe.';
    form?.before(notice);
  }
}

document.querySelectorAll('form.needs-validation').forEach(form => {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    form.querySelectorAll('input, textarea, select').forEach(field => UM.clearFieldError(field));
    form.classList.add('was-validated');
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
        let attached = false;
        if (Array.isArray(details)) {
          details.forEach(item => {
            const fieldName = (item.loc || []).at(-1);
            const fieldMessage = fieldName === 'password'
              ? 'Le mot de passe doit contenir au moins 8 caractères.'
              : fieldName === 'email'
                ? 'Saisissez une adresse e-mail valide.'
                : item.msg;
            attached = UM.showFieldError(form, fieldName, fieldMessage) || attached;
          });
        }
        const apiMessage = result.error?.message || result.detail || '';
        if (isRegister && /déjà utilisée/i.test(apiMessage)) {
          attached = UM.showFieldError(form, 'email', 'Cette adresse e-mail est déjà utilisée.') || attached;
        } else if (!isRegister && response.status === 401) {
          attached = UM.showFieldError(form, 'password', 'Adresse e-mail ou mot de passe incorrect.') || attached;
        }
        if (attached) {
          submit.disabled = false;
          return;
        }
        throw new Error(apiMessage || 'Connexion impossible. Vérifiez les informations saisies.');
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
