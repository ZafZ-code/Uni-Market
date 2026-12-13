const profileForm = document.getElementById('profile-form');

if (profileForm) {
  const fullNameField = profileForm.elements.full_name;
  const emailField = profileForm.elements.email;
  const passwordField = profileForm.elements.password;
  const confirmField = profileForm.elements.confirm_password;
  const successBox = document.getElementById('profile-success');
  const loginLink = document.getElementById('profile-login-link');
  profileForm.querySelectorAll('input, button').forEach(field => { field.disabled = true; });

  UM.refreshCurrentUser().then(currentUser => {
    if (currentUser) {
      fullNameField.value = currentUser.full_name || '';
      emailField.value = currentUser.email || '';
      profileForm.querySelectorAll('input, button').forEach(field => { field.disabled = false; });
    } else {
      location.href = 'login.html?next=profil.html';
    }
  });

  confirmField.addEventListener('input', () => {
    confirmField.setCustomValidity(confirmField.value && confirmField.value !== passwordField.value
      ? 'Les mots de passe ne correspondent pas.' : '');
  });
  passwordField.addEventListener('input', () => {
    confirmField.setCustomValidity(confirmField.value && confirmField.value !== passwordField.value
      ? 'Les mots de passe ne correspondent pas.' : '');
  });

  profileForm.addEventListener('submit', async event => {
    event.preventDefault();
    profileForm.querySelectorAll('input, textarea, select').forEach(field => UM.clearFieldError(field));
    confirmField.setCustomValidity(confirmField.value !== passwordField.value
      ? 'Les mots de passe ne correspondent pas.' : '');
    profileForm.classList.add('was-validated');
    if (!profileForm.checkValidity()) return;

    const changes = {
      full_name: fullNameField.value.trim(),
      email: emailField.value.trim()
    };
    const isPasswordChange = passwordField.value.length > 0;
    if (isPasswordChange) changes.password = passwordField.value;

    const submitButton = profileForm.querySelector('[type="submit"]');
    submitButton.disabled = true;
    try {
      const response = await fetch(`${UM.apiBase}/users/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${UM.token}`
        },
        body: JSON.stringify(changes)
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
            attached = UM.showFieldError(profileForm, fieldName, fieldMessage) || attached;
          });
        }
        const apiMessage = result.error?.message || result.detail || '';
        if (/déjà utilisée/i.test(apiMessage)) {
          attached = UM.showFieldError(profileForm, 'email', 'Cette adresse e-mail est déjà utilisée.') || attached;
        }
        if (attached) {
          submitButton.disabled = false;
          return;
        }
        throw new Error(apiMessage || 'Impossible de mettre à jour votre profil.');
      }

      localStorage.setItem('um_user', JSON.stringify(result));
      if (isPasswordChange) {
        localStorage.removeItem('um_access_token');
        localStorage.removeItem('um_user');
        profileForm.classList.add('d-none');
        loginLink.href = `login.html?password_changed=1&email=${encodeURIComponent(result.email)}`;
        successBox.classList.remove('d-none');
      } else {
        UM.syncAuthNav();
        UM.toast('Votre profil a été mis à jour.');
        submitButton.disabled = false;
      }
    } catch (error) {
      UM.toast(error.message || 'API inaccessible. Vérifiez que le backend est lancé.');
      submitButton.disabled = false;
    }
  });
}
